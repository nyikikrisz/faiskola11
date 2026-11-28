// ====== EmailJS beállítások (emailjs.com → Account / Email Services / Email Templates) ======
const EMAILJS = {
    publicKey:  "IDE_A_PUBLIC_KEY",
    serviceId:  "IDE_A_SERVICE_ID",
    templateId: "IDE_A_TEMPLATE_ID",
};
// ============================================================================================

emailjs.init({ publicKey: EMAILJS.publicKey });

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

    if (form.elements.website.value) return; // bot
    if (!validate()) return;

    // egyszerű időkorlát: ne lehessen percenként sokat küldeni
    const last = Number(localStorage.getItem("lastOrder") || 0);
    if (Date.now() - last < 60_000) {
        status.textContent = "Kérjük, várj egy percet az újabb küldés előtt.";
        status.classList.add("is-error");
        return;
    }

    const f = form.elements;
    const params = {
        to_email: f.email.value.trim(),   // a sablonban: To Email = {{to_email}}
        name: f.name.value.trim(),
        phone: f.phone.value.trim() || "—",
        tree: f.tree.value,
        qty: f.qty.value,
        delivery: delivery.checked ? "Igen" : "Nem",
        address: delivery.checked ? f.address.value.trim() : "—",
        message: f.message.value.trim() || "—",
        order_id: "FAS-" + Date.now().toString(36).toUpperCase(),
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
        console.error(err);
        status.textContent = "Nem sikerült elküldeni. Próbáld újra, vagy írj nekünk e-mailben.";
        status.classList.add("is-error");
        btn.disabled = false;
        btn.textContent = "Ajánlatot kérek";
    }
});
