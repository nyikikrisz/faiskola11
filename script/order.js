
const EMAILJS = {
    publicKey:  "HLkMENyhmISBe11eA",
    serviceId:  "service_21nme7d",
    templateId: "template_j8mzzfy",
};

const SITE_URL = "https://nyikikrisz.github.io/faiskola11";

const TREE_IMAGES = {
    "Cseresznye": "cseresznye-prunus-avium.png",
    "Kajszibarack": "kajszibarack-prunus-armeniaca.png",
    "Almafa": "almafa-malus-domestica.png",
    "Smaragd tuja": "smaragd-tuja-thuja-occidentalis-smaragd.png",
    "Leyland-ciprus": "leyland-ciprus-cupressocyparis-leylandii.png",
    "Ezüstfenyő": "ezustfenyo-picea-pungens-glauca.png",
    "Gömbjuhar": "gombjuhar-acer-platanoides-globosum.png",
    "Vérlevelű juhar": "verlevelu-juhar.png",
    "Japán díszcseresznye": "japan-diszcseresznye.png",
    "Vérszilva": "verszilva.png",
    "Gömb szivarfa": "gomb-szivarfa.png",
    "Selyemakác": "selyemakac.png",
    "Liliomfa / Magnólia": "liliomfa-magnolia.png",
    "Ezüst hárs": "ezust-hars.png",
    "Szomorú fűz": "szomoru-fuz.png",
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
        return;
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
        to_email: f.email.value.trim(),   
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