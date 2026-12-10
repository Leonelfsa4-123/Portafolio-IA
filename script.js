/* =========================================================
   script.js - Portafolio de Mambo
   Contenido: 1) loader  2) tema claro/oscuro  3) buscador
   4) skills y proyectos  5) modelo 3D con carga inteligente
   6) aparición al hacer scroll  7) formulario de contacto
   ========================================================= */

/* 1) LOADER: cubre la pantalla hasta que todo (imágenes, fuentes) termine
   de cargar. El setTimeout es un "seguro": si la red es muy lenta y
   'load' tarda demasiado, igual se muestra el contenido a los 5 s. */
function ocultarLoader() {
    document.body.classList.add("cargado");
}
window.addEventListener("load", ocultarLoader);
setTimeout(ocultarLoader, 5000);

/* 2) TEMA CLARO/OSCURO: el tema vive en data-tema de <html>; el CSS solo
   redefine variables. Se guarda en localStorage. Si el visitante nunca
   eligió, el sitio sigue el tema de su sistema (y reacciona si cambia).
   Al pulsar, se usa la View Transitions API para revelar el nuevo tema
   con un círculo que crece desde el botón; si el navegador no la soporta
   (o prefiere menos movimiento) el cambio es directo. */
const btnTema = document.getElementById("btnTema");
const metaColor = document.querySelector('meta[name="theme-color"]');
const sistemaOscuro = matchMedia("(prefers-color-scheme: dark)");
const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)");

function aplicarTema(tema) {
    document.documentElement.dataset.tema = tema;
    btnTema.setAttribute("aria-checked", tema === "dark");
    // color de la barra del navegador en celulares
    if (metaColor) metaColor.content = tema === "dark" ? "#12131a" : "#eeeff1";
}

btnTema.addEventListener("click", function () {
    const nuevo = document.documentElement.dataset.tema === "dark" ? "light" : "dark";
    try { localStorage.setItem("tema", nuevo); } catch (e) { /* modo privado */ }

    if (!document.startViewTransition || menosMovimiento.matches) {
        aplicarTema(nuevo);
        return;
    }
    // centro del círculo = centro del botón; radio = hasta la esquina más lejana
    const caja = btnTema.getBoundingClientRect();
    const x = caja.left + caja.width / 2;
    const y = caja.top + caja.height / 2;
    const radio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    const transicion = document.startViewTransition(function () { aplicarTema(nuevo); });
    transicion.ready.then(function () {
        document.documentElement.animate(
            { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radio + "px at " + x + "px " + y + "px)"] },
            { duration: 650, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" }
        );
    });
});

sistemaOscuro.addEventListener("change", function (e) {
    let guardado = null;
    try { guardado = localStorage.getItem("tema"); } catch (err) { }
    if (!guardado) aplicarTema(e.matches ? "dark" : "light");
});
aplicarTema(document.documentElement.dataset.tema || "light");

/* 3) BUSCADOR: al enviar, busca primero por id/título de sección y, si no
   encuentra, por cualquier texto dentro. Si hay resultado, hace scroll
   suave y resalta la sección; si no, hace "temblar" el campo. */
const buscador = document.getElementById("buscador");
const buscar = document.getElementById("buscar");
const secciones = document.querySelectorAll("main section");

function normalizar(texto) {
    return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function buscarSeccion(consulta) {
    // primero por id o título, si no hay, por cualquier texto de la sección
    for (const seccion of secciones) {
        const h2 = seccion.querySelector("h2");
        const titulo = seccion.id + " " + (h2 ? h2.textContent : "");
        if (normalizar(titulo).includes(consulta)) return seccion;
    }
    for (const seccion of secciones) {
        if (normalizar(seccion.innerText).includes(consulta)) return seccion;
    }
    return null;
}

buscador.addEventListener("submit", function (e) {
    e.preventDefault();

    const consulta = normalizar(buscar.value.trim());
    if (consulta === "") return;

    const seccion = buscarSeccion(consulta);
    buscador.classList.remove("sin-resultados");

    if (seccion) {
        seccion.scrollIntoView({ behavior: "smooth" });
        // se quita y se vuelve a poner para que la animación se repita
        seccion.classList.remove("encontrado");
        void seccion.offsetWidth;
        seccion.classList.add("encontrado");
    } else {
        void buscador.offsetWidth;
        buscador.classList.add("sin-resultados");
    }
});

buscar.addEventListener("input", function () {
    buscador.classList.remove("sin-resultados");
});


/* 4) SKILLS: cada tarjeta guarda su nivel en data-nivel (0-100).
   Se crean 10 bloques por barra; al entrar en pantalla (IntersectionObserver)
   se encienden los bloques correspondientes uno por uno y el porcentaje
   cuenta de 0 al nivel. unobserve() hace que solo se anime una vez. */
const celdas = document.querySelectorAll(".cell");

for (const celda of celdas) {
    celda.querySelector(".barra").innerHTML = "<i></i>".repeat(10);
}

function animarSkill(celda) {
    const nivel = Number(celda.dataset.nivel);
    const llenos = Math.round(nivel / 10);
    const bloques = celda.querySelectorAll(".barra i");
    const pct = celda.querySelector(".pct");

    for (let i = 0; i < llenos; i++) {
        setTimeout(function () {
            bloques[i].classList.add("on");
            if (i === llenos - 1) bloques[i].classList.add("tip");
        }, i * 90);
    }

    let numero = 0;
    const contador = setInterval(function () {
        numero++;
        pct.textContent = numero + "%";
        if (numero >= nivel) clearInterval(contador);
    }, 900 / nivel);
}

const observador = new IntersectionObserver(function (entradas) {
    for (const entrada of entradas) {
        if (entrada.isIntersecting) {
            animarSkill(entrada.target);
            observador.unobserve(entrada.target);
        }
    }
}, { threshold: 0.5 });

for (const celda of celdas) {
    observador.observe(celda);
}


/* 4b) PROYECTOS: cada tarjeta tiene data-cat con su categoría. Al pulsar un
   filtro se oculta/muestra con la clase .oculto, se reinicia la animación
   de entrada y el contador cuenta hasta el nuevo total. */
const filtros = document.querySelectorAll(".filtro");
const tarjetas = document.querySelectorAll(".proy");
const contadorProy = document.getElementById("contadorProy");
let temporizadorContador;

function contarHasta(destino) {
    clearInterval(temporizadorContador);
    let actual = Number(contadorProy.textContent);
    temporizadorContador = setInterval(function () {
        actual += actual < destino ? 1 : -1;
        contadorProy.textContent = actual;
        if (actual === destino) clearInterval(temporizadorContador);
    }, 120);
}

for (const boton of filtros) {
    boton.addEventListener("click", function () {
        const filtro = boton.dataset.filtro;
        let visibles = 0;
        for (const f of filtros) f.classList.toggle("activo", f === boton);
        for (const t of tarjetas) {
            const mostrar = filtro === "todos" || t.dataset.cat === filtro;
            t.classList.toggle("oculto", !mostrar);
            t.classList.remove("entrando");
            if (mostrar) {
                visibles++;
                void t.offsetWidth;              // reinicia la animación
                t.classList.add("entrando");
            }
        }
        contarHasta(visibles);
    });
}

/* Cartas: con mouse, la inclinación (--rx/--ry) y el brillo (--px) se
   calculan según la posición del cursor dentro de la carta. En pantallas
   táctiles no hay hover, así que un toque voltea la carta (.volteada). */
const conMouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
for (const t of tarjetas) {
    if (conMouse && !menosMovimiento.matches) {
        t.addEventListener("mousemove", function (e) {
            const r = t.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width - 0.5;
            const py = (e.clientY - r.top) / r.height - 0.5;
            t.style.setProperty("--ry", (px * 14) + "deg");
            t.style.setProperty("--rx", (-py * 14) + "deg");
            t.style.setProperty("--px", px + 0.5);
        });
        t.addEventListener("mouseleave", function () {
            t.style.setProperty("--rx", "0deg");
            t.style.setProperty("--ry", "0deg");
        });
    } else {
        t.addEventListener("click", function (e) {
            if (e.target.closest("a")) return;   // el link sí debe abrirse
            t.classList.toggle("volteada");
        });
    }
}

/* 5) MODELO 3D (Three.js, 100% local salvo la librería): un cubo con la foto
   de Mambo y los logos de tus tecnologías orbitando. Es ligero: texturas de
   256-512 px, sin modelos pesados. Ahorros de rendimiento:
   - Three.js se descarga solo cuando la sección se ve (o al pulsar el botón
     si hay ahorro de datos / conexión 2G-3G).
   - El render se pausa si la sección no está en pantalla o la pestaña está oculta.
   - Resolución limitada a 2x y sin pasos extra de postprocesado. */
const visorCarga = document.getElementById("visorCarga");
const lienzo = document.getElementById("lienzo3d");
const btn3d = document.getElementById("btn3d");
const aviso3d = document.getElementById("aviso3d");
let cargando3D = false;

function falla3D(mensaje) {
    cargando3D = false;
    visorCarga.classList.remove("listo");
    visorCarga.classList.add("manual");
    aviso3d.textContent = mensaje;
    btn3d.textContent = "Reintentar";
}

function cargar3D() {
    if (cargando3D) return;
    cargando3D = true;
    visorCarga.classList.remove("manual");
    aviso3d.textContent = "Cargando modelo…";
    // primero el motor 3D (CDN) y luego las texturas locales
    cargarScript("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js")
        .then(function () { return cargarScript("texturas3d.js"); })
        .then(iniciar3D)
        .catch(function () { falla3D("No se pudo descargar el modelo 3D. Revisa tu conexión."); });
}

function cargarScript(src) {
    return new Promise(function (ok, error) {
        const s = document.createElement("script");
        s.src = src;
        s.onload = ok;
        s.onerror = error;
        document.head.appendChild(s);
    });
}

function iniciar3D() {
    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
    } catch (e) {
        return falla3D("Tu navegador no pudo iniciar WebGL.");
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;

    const escena = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camara.position.z = 8;
    escena.add(new THREE.AmbientLight(0xffffff, 0.85));
    const luz = new THREE.DirectionalLight(0xffffff, 0.9);
    luz.position.set(3, 4, 5);
    escena.add(luz);

    const grupo = new THREE.Group();   // todo lo que gira junto al arrastrar
    escena.add(grupo);

    // textura = imagen que se "pega" al objeto; se avisa cuando todas cargaron
    const cargadorTex = new THREE.TextureLoader();
    let pendientes = 6;
    function textura(ruta) {
        const t = cargadorTex.load(TEXTURAS3D[ruta], listo, undefined, listo);
        t.encoding = THREE.sRGBEncoding;
        return t;
    }
    function listo() {
        if (--pendientes === 0) visorCarga.classList.add("listo");
    }

    // cubo plano con la foto en las dos caras grandes y azul en los bordes
    const borde = new THREE.MeshStandardMaterial({ color: 0x4a76ee });
    const cara = new THREE.MeshStandardMaterial({ map: textura("mambo") });
    grupo.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 0.4), [borde, borde, borde, borde, cara, cara]));

    // malla de alambre alrededor para dar sensación de profundidad
    const malla = new THREE.Mesh(
        new THREE.IcosahedronGeometry(3.6, 1),
        new THREE.MeshBasicMaterial({ color: 0xff8a3d, wireframe: true, transparent: true, opacity: 0.25 })
    );
    grupo.add(malla);

    // logos: Sprites (siempre miran a la cámara) repartidos en una órbita
    const logos = ["html", "css", "js", "node", "react"].map(function (nombre, i) {
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura(nombre), transparent: true }));
        sprite.scale.set(1, 1, 1);
        sprite.userData.fase = (i / 5) * Math.PI * 2;
        grupo.add(sprite);
        return sprite;
    });

    // arrastrar para girar (pointer events: sirve con mouse y dedo)
    let arrastrando = false, ultimoX = 0, ultimoY = 0;
    lienzo.addEventListener("pointerdown", function (e) {
        arrastrando = true; ultimoX = e.clientX; ultimoY = e.clientY;
        lienzo.setPointerCapture(e.pointerId);
    });
    lienzo.addEventListener("pointermove", function (e) {
        if (!arrastrando) return;
        grupo.rotation.y += (e.clientX - ultimoX) * 0.01;
        grupo.rotation.x = Math.max(-1, Math.min(1, grupo.rotation.x + (e.clientY - ultimoY) * 0.01));
        ultimoX = e.clientX; ultimoY = e.clientY;
    });
    lienzo.addEventListener("pointerup", function () { arrastrando = false; });
    lienzo.addEventListener("pointercancel", function () { arrastrando = false; });

    // el tamaño del canvas sigue al contenedor (responsive)
    function ajustar() {
        const w = lienzo.clientWidth, h = lienzo.clientHeight;
        renderer.setSize(w, h, false);
        camara.aspect = w / h;
        camara.updateProjectionMatrix();
    }
    new ResizeObserver(ajustar).observe(lienzo);
    ajustar();

    // solo se dibuja si el visor está en pantalla y la pestaña visible
    let enPantalla = true;
    new IntersectionObserver(function (e) { enPantalla = e[0].isIntersecting; }).observe(lienzo);

    function dibujar(ms) {
        requestAnimationFrame(dibujar);
        if (!enPantalla || document.hidden) return;
        const t = ms / 1000;
        if (!arrastrando && !menosMovimiento.matches) {
            grupo.rotation.y += 0.004;                   // giro lento en reposo
            grupo.rotation.x *= 0.95;                    // vuelve poco a poco al frente
        }
        malla.rotation.y = -t * 0.15;
        for (const s of logos) {
            const ang = s.userData.fase + t * 0.5;       // posición en la órbita
            s.position.set(Math.cos(ang) * 3.1, Math.sin(t + s.userData.fase) * 0.4, Math.sin(ang) * 3.1);
        }
        renderer.render(escena, camara);
    }
    requestAnimationFrame(dibujar);
}

// red limitada (Network Information API): no se descarga nada hasta que el usuario lo pida
btn3d.addEventListener("click", cargar3D);
const red = navigator.connection;
if (red && (red.saveData || /^(slow-2g|2g|3g)$/.test(red.effectiveType))) {
    visorCarga.classList.add("manual");
    aviso3d.textContent = "Conexión limitada: el modelo 3D descarga el motor 3D (~700 KB).";
} else {
    const vigia3d = new IntersectionObserver(function (entradas) {
        if (entradas[0].isIntersecting) {
            cargar3D();
            vigia3d.disconnect();
        }
    }, { rootMargin: "200px" });
    vigia3d.observe(document.getElementById("mambo3d"));
}

/* 6) APARICIÓN AL HACER SCROLL: la clase .reveal se agrega desde JS (no en
   el HTML) para que, si JS falla, el contenido siga visible. */
const vigiaReveal = new IntersectionObserver(function (entradas) {
    for (const e of entradas) {
        if (e.isIntersecting) {
            e.target.classList.add("visible");
            vigiaReveal.unobserve(e.target);
        }
    }
}, { threshold: 0.12 });

for (const seccion of secciones) {
    seccion.classList.add("reveal");
    vigiaReveal.observe(seccion);
}

/* 7) FORMULARIO: no hay servidor, así que arma un enlace mailto con los
   datos y abre el correo del visitante. */
const formulario = document.getElementById("formContacto");

formulario.addEventListener("submit", function (e) {
    e.preventDefault();

    const datos = new FormData(formulario);
    const asunto = datos.get("tema") || "Mensaje desde el portafolio";
    const cuerpo = datos.get("mensaje") + "\n\n" + datos.get("nombre") + " - " + datos.get("correo");

    window.location.href = "mailto:mambo@example.com?subject=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(cuerpo);
});