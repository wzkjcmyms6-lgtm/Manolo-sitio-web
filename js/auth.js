// Pantalla de login que protege todo el sitio. Cada página avisa cuándo
// puede empezar a leer sus datos de Firestore usando onAuthReady(), en vez
// de arrancar apenas carga el archivo (todavía no habría usuario).
let currentUser = null;
const authReadyCallbacks = [];

function onAuthReady(callback) {
  if (currentUser) callback(currentUser);
  else authReadyCallbacks.push(callback);
}

// Abrir directo en Inicio (D-177): si la última vez había sesión, index.html
// muestra la app de una (html.con-sesion) mientras Firebase la confirma, en
// vez del login. Esta marca se guarda al entrar y se borra al salir.
const MARCA_SESION = "manolo.sesion";
function marcarSesion(si) {
  try {
    if (si) localStorage.setItem(MARCA_SESION, "1");
    else { localStorage.removeItem(MARCA_SESION); localStorage.removeItem("manolo.saludo.texto"); }
  } catch (e) { /* sin almacenamiento */ }
  if (!si) document.documentElement.classList.remove("con-sesion");
}
// La app ya está armada (D-177): con la sesión de la última vez, se muestra.
const appArmada = () => document.documentElement.classList.add("con-inicio");
function showApp() {
  document.getElementById("login-screen").hidden = true;
  document.getElementById("app-content").hidden = false;
  appArmada();
  marcarSesion(true);
}
function showLogin() {
  marcarSesion(false);
  document.getElementById("login-screen").hidden = false;
  document.getElementById("app-content").hidden = true;
}

// Firebase Auth solo entiende "correo + contraseña" por dentro; para que
// vos veas un login simple de usuario + contraseña, convertimos el nombre
// de usuario a una dirección interna que nunca se muestra ni se usa para
// enviar nada (ej: "Manolo" -> "manolo@manolo-panel.local").
function usernameToEmail(username) {
  const clean = username.trim().toLowerCase().replace(/\s+/g, "");
  return clean + "@manolo-panel.local";
}

function translateAuthError(code) {
  const map = {
    "auth/invalid-email": "Ese usuario no es válido.",
    "auth/user-not-found": "No existe una cuenta con ese usuario.",
    "auth/wrong-password": "Contraseña incorrecta.",
    "auth/invalid-credential": "Usuario o contraseña incorrectos.",
    "auth/too-many-requests": "Demasiados intentos. Probá de nuevo en unos minutos.",
    "auth/network-request-failed": "Sin conexión. Revisá tu internet."
  };
  return map[code] || "No se pudo iniciar sesión. Intentá de nuevo.";
}

// Contraseña: por defecto pide el teclado de números (inputmode="numeric"
// sigue siendo un campo de contraseña oculto, con autocompletado). En el
// iPhone ese teclado no tiene letras, así que un botón cambia a teclado de
// letras y el teléfono lo recuerda. Otro botón muestra u oculta lo escrito.
const CLAVE_TECLADO = "manolo.login.teclado";
function prepararCampoClave() {
  const campo = document.getElementById("login-password");
  const ver = document.getElementById("login-ver");
  const teclado = document.getElementById("login-teclado");
  let letras = false;
  try { letras = localStorage.getItem(CLAVE_TECLADO) === "letras"; } catch (e) { /* sin almacenamiento */ }
  function pintarTeclado() {
    campo.setAttribute("inputmode", letras ? "text" : "numeric");
    teclado.textContent = letras ? "Usar teclado de números" : "Usar teclado de letras";
  }
  pintarTeclado();
  teclado.addEventListener("click", () => {
    letras = !letras;
    try { localStorage.setItem(CLAVE_TECLADO, letras ? "letras" : "numeros"); } catch (e) { /* sin almacenamiento */ }
    pintarTeclado();
    // El teclado nuevo aparece al volver a enfocar el campo.
    campo.blur();
    campo.focus();
  });
  ver.addEventListener("click", () => {
    const mostrar = campo.type === "password";
    campo.type = mostrar ? "text" : "password";
    ver.setAttribute("aria-pressed", String(mostrar));
    ver.setAttribute("aria-label", mostrar ? "Ocultar contraseña" : "Mostrar contraseña");
    ver.innerHTML = ICONS[mostrar ? "eyeOff" : "eye"];
    campo.focus();
  });
  // Al enviar vuelve a quedar oculta (y el gestor de contraseñas la reconoce).
  return function ocultar() {
    if (campo.type === "password") return;
    campo.type = "password";
    ver.setAttribute("aria-pressed", "false");
    ver.setAttribute("aria-label", "Mostrar contraseña");
    ver.innerHTML = ICONS.eye;
  };
}

document.addEventListener("DOMContentLoaded", () => {
  // Cuando terminen de armarse todas las pantallas (los demás avisos de
  // DOMContentLoaded: íconos, versículo, menú…), la app se ve (D-177).
  setTimeout(appArmada, 0);
  const form = document.getElementById("login-form");
  const errorEl = document.getElementById("login-error");
  const ocultarClave = prepararCampoClave();

  form.addEventListener("submit", e => {
    e.preventDefault();
    errorEl.hidden = true;
    const email = usernameToEmail(document.getElementById("login-username").value);
    const password = document.getElementById("login-password").value;
    const submitBtn = form.querySelector("button[type=submit]");
    submitBtn.disabled = true;
    ocultarClave();

    auth.signInWithEmailAndPassword(email, password)
      .then(cred => {
        // Firebase confirmó usuario y contraseña: recién ahora es un inicio
        // de sesión real (js/accesos.js lo registra para el administrador).
        document.dispatchEvent(new CustomEvent("manolo:inicio-sesion", { detail: { user: cred && cred.user } }));
      })
      .catch(err => {
        errorEl.textContent = translateAuthError(err.code);
        errorEl.hidden = false;
      })
      .finally(() => { submitBtn.disabled = false; });
  });

  // Delegado: el botón de "Cerrar sesión" lo arma modules.js dentro del
  // menú, así que puede no existir todavía cuando este listener se registra.
  document.addEventListener("click", e => {
    if (e.target.closest("#logout-btn")) { marcarSesion(false); auth.signOut(); }
  });

  auth.onAuthStateChanged(user => {
    if (user) {
      currentUser = user;
      showApp();
      authReadyCallbacks.forEach(cb => cb(user));
      authReadyCallbacks.length = 0;
    } else if (currentUser) {
      // Se cerró la sesión con la página abierta: recargar limpia todo
      // (listeners de Firestore, datos en memoria, formularios).
      marcarSesion(false);
      window.location.reload();
    } else {
      showLogin();
    }
  });
});
