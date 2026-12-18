(() => {
  "use strict";

  const form = document.getElementById("property-interest-form");
  const button = document.getElementById("submit-button");
  const status = document.getElementById("form-status");

  if (!form || !button || !status) return;

  const field = name => form.elements.namedItem(name);

  const showStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("error", isError);
  };

  form.addEventListener("submit", async event => {
    event.preventDefault();
    showStatus("");

    if (!form.reportValidity()) return;

    const details = String(field("interest_details").value || "").trim();
    const fullName = String(field("full_name").value || "").trim();
    const rawPhone = String(field("phone").value || "").trim();
    const phone = rawPhone.replace(/\D/g, "");
    const email = String(field("email").value || "").trim().toLowerCase();

    if (details.length < 100 || details.length > 5000) {
      showStatus("Cuéntanos un poco más. Tu descripción debe tener entre 100 y 5,000 caracteres.", true);
      field("interest_details").focus();
      return;
    }

    if (phone.length < 10 || phone.length > 15) {
      showStatus("Revisa el número de teléfono. Debe contener entre 10 y 15 dígitos.", true);
      field("phone").focus();
      return;
    }

    if (!window.supabase || !window.RM_SUPABASE_URL || !window.RM_SUPABASE_PUBLISHABLE_KEY) {
      showStatus("No fue posible conectar el formulario. Inténtalo de nuevo más tarde.", true);
      return;
    }

    const client = window.supabase.createClient(
      window.RM_SUPABASE_URL,
      window.RM_SUPABASE_PUBLISHABLE_KEY
    );

    const record = {
      full_name: fullName,
      phone,
      email,
      operation_type: "compra",
      property_type: null,
      purchase_goal: null,
      needs: details,
      interest_details: details,
      preferred_zone: null,
      budget_min: null,
      budget_max: null,
      payment_method: null,
      credit_type: null,
      credit_status: null,
      purchase_timeline: null,
      contact_preference: "WhatsApp",
      additional_notes: null,
      source_page: window.location.href
    };

    button.disabled = true;
    button.textContent = "Enviando…";

    try {
      const { error } = await client
        .from("rm_property_leads")
        .insert(record);

      if (error) throw error;

      form.reset();
      showStatus("Gracias. Recibimos tu solicitud y nos pondremos en contacto contigo.");
    } catch (error) {
      console.error("No se pudo registrar la solicitud inmobiliaria.", error);
      showStatus("No pudimos enviar tu solicitud en este momento. Revisa tu conexión e inténtalo nuevamente.", true);
    } finally {
      button.disabled = false;
      button.textContent = "Enviar solicitud";
    }
  });
})();