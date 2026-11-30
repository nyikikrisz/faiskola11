// ====== EmailJS beállítások (emailjs.com → Account / Email Services / Email Templates) ======
const EMAILJS = {
    publicKey:  "HLkMENyhmISBe11eA",
    serviceId:  "service_21nme7d",
    templateId: "template_j8mzzfy",
};
// ============================================================================================

// A weboldalad nyilvános címe (pl. "https://fas.example.hu"). Az e-mailben a fa képe és a
// "Vissza a főoldalra" gomb ebből áll össze – ha üres, ezek egyszerűen kimaradnak.
const SITE_URL = "";

// A <select> szövege → kép a kepek/ mappában
const TREE_IMAGES = {
    "Cseresznye": "cseresznye.png",
    "Kajszibarack": "kajszibarack.png",
    "Almafa": "almafa.png",
    "Smaragd tuja": "smaragdtuja.png",
    "Leyland-ciprus": "layland-ciprus.png",
    "Ezüstfenyő": "ezustfenyo.png",
    "Gömbjuhar": "gombjuhar.png",
    "Vérlevelű juhar": "verlevelujuhar.png",
    "Japán díszcseresznye": "japancseresznye.png",
    "Vérszilva": "verszilva.png",
    "Gömb szivarfa": "gombszivar.png",
    "Selyemakác": "selyemakác.png",
    "Liliomfa / Magnólia": "lilliomfa.png",
    "Ezüst hárs": "ezusthars.png",
    "Szomorú fűz": "szomorufuz.png",
};

if (typeof emailjs === "undefined") {
    console.error("Az EmailJS könyvtár nem töltődött be (nézd meg a <script> sort az order.html-ben).");
} else {
    emailjs.init({ publicKey: EMAILJS.publicKey });
}

const form = document.getElementById("order-form");
const btn = document.getElementById("submit-btn");
const status = document.getElementById("form-status");
const delivery = document.getElementById("delivery");
const addressField = document.getElementById("address-field");

delivery.addEventListener("change", () => {
    addressField.hidden = !delivery.checked;
    if (!delivery.checked) clearError("address");
});

function setError(id, msg) {
    document.getElementById("err-" + id).textContent = msg;
    document.getElementById(id).closest(".field").classList.add("invalid");
}
function clearError(id) {
    document.getElementById("err-" + id).textContent = "";
    document.getElementById(id).closest(".field").classList.remove("invalid");
}

function validate() {
    ["name", "email", "phone", "tree", "qty", "address"].forEach(clearError);
    let firstBad = null;
    const fail = (id, msg) => { setError(id, msg); firstBad ??= id; };

    const v = id => form.elements[id].value.trim();
    if (v("name").length < 2) fail("name", "Add meg a neved.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("email"))) fail("email", "Adj meg érvényes e-mail-címet.");
    if (v("phone") && !/^[+\d][\d\s\-/()]{6,}$/.test(v("phone"))) fail("phone", "Ellenőrizd a telefonszámot.");
    if (!v("tree")) fail("tree", "Válassz egy fát.");
    const qty = Number(v("qty"));
    if (!Number.isInteger(qty) || qty < 1 || qty > 500) fail("qty", "1 és 500 közötti darabszámot adj meg.");
    if (delivery.checked && v("address").length < 6) fail("address", "Add meg a szállítási címet.");

    if (firstBad) document.getElementById(firstBad).focus();
    return !firstBad;
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.textContent = "";
    status.classList.remove("is-error");

    if (form.elements.website.value) {
        console.warn("A rejtett spamcsapda-mező ki van töltve, ezért nem küldtem el.");
        return; // bot
    }
    if (typeof emailjs === "undefined") {
        status.textContent = "Az e-mail-küldő nem töltődött be. Frissítsd az oldalt, vagy ellenőrizd az internetkapcsolatot.";
        status.classList.add("is-error");
        return;
    }
    if (EMAILJS.templateId.startsWith("IDE_")) {
        status.textContent = "Hiba: az order.js-ben még nincs beírva az EmailJS template ID.";
        status.classList.add("is-error");
        return;
    }
    if (!validate()) return;

    // egyszerű időkorlát: ne lehessen percenként sokat küldeni
    const last = Number(localStorage.getItem("lastOrder") || 0);
    if (Date.now() - last < 60_000) {
        status.textContent = "Kérjük, várj egy percet az újabb küldés előtt.";
        status.classList.add("is-error");
        return;
    }

    const f = form.elements;
    const base = SITE_URL.trim().replace(/\/+$/, "");
    const treeFile = TREE_IMAGES[f.tree.value];
    const params = {
        to_email: f.email.value.trim(),   // a sablonban: To Email = {{to_email}}
        name: f.name.value.trim(),
        phone: f.phone.value.trim() || "—",
        tree: f.tree.value,
        qty: f.qty.value,
        delivery_info: delivery.checked ? "Igen – " + f.address.value.trim() : "Nem",
        message: f.message.value.trim() || "—",
        order_id: "FAS-" + Date.now().toString(36).toUpperCase(),
        order_date: new Date().toLocaleString("hu-HU", {
            year: "numeric", month: "long", day: "numeric",
            hour: "2-digit", minute: "2-digit",
        }),
        // az e-mailben csak teljes (https://…) cím működik, ezért kell a SITE_URL
        tree_image: base && treeFile ? `${base}/kepek/${encodeURIComponent(treeFile)}` : "",
        site_url: base ? base + "/" : "",
    };

    btn.disabled = true;
    btn.textContent = "Küldés…";

    try {
        await emailjs.send(EMAILJS.serviceId, EMAILJS.templateId, params);
        localStorage.setItem("lastOrder", String(Date.now()));
        document.getElementById("success-email").textContent = params.to_email;
        form.hidden = true;
        document.getElementById("success").hidden = false;
        document.getElementById("order-card").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
        console.error("EmailJS hiba:", err?.status, err?.text || err);
        status.textContent = "Nem sikerült elküldeni (" + (err?.text || err?.message || "ismeretlen hiba") + "). Próbáld újra, vagy írj nekünk e-mailben.";
        status.classList.add("is-error");
        btn.disabled = false;
        btn.textContent = "Ajánlatot kérek";
    }
});