(() => {
  "use strict";

  const form = document.getElementById("property-interest-form");
  const button = document.getElementById("submit-button");
  const status = document.getElementById("form-status");

  if (!form || !button || !status) return;

  const field = name => form.elements.namedItem(name);

  const value = name => String(field(name).value || "").trim();

  const showStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("error", isError);
  };

  form.addEventListener("submit", async event => {
    event.preventDefault();
    showStatus("");

    if (!form.reportValidity()) return;

    const answers = [
      ["Tipo de propiedad", value("property_type")],
      ["Propósito de compra", value("purchase_goal")],
      ["Ubicación deseada", value("preferred_zone")],
      ["Características de la propiedad", value("property_features")],
      ["Presupuesto aproximado", value("budget")],
      ["Forma de compra", value("payment_method")],
      ["Plazo para concretar", value("purchase_timeline")],
      ["Detalles adicionales", value("additional_notes")]
    ];

    const details = answers
      .filter(([, answer]) => answer.length > 0)
      .map(([question, answer]) => question + ": " + answer)
      .join("\n\n");

    if (details.length < 100 || details.length > 5000) {
      showStatus("Revisa tus respuestas. La información de tu búsqueda debe sumar entre 100 y 5,000 caracteres.", true);
      field("property_features").focus();
      return;
    }

    const fullName = value("full_name");
    const rawPhone = value("phone");
    const phone = rawPhone.replace(/\D/g, "");
    const email = value("email").toLowerCase();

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
      property_type: value("property_type"),
      purchase_goal: value("purchase_goal"),
      needs: details,
      interest_details: details,
      preferred_zone: value("preferred_zone"),
      budget_min: null,
      budget_max: null,
      payment_method: value("payment_method"),
      credit_type: null,
      credit_status: null,
      purchase_timeline: value("purchase_timeline"),
      contact_preference: "WhatsApp",
      additional_notes: value("additional_notes") || null,
      source_page: window.location.href
    };

    button.disabled = true;
    button.textContent = "Enviando…";

    // Abrimos una pestaña desde el gesto del usuario para evitar bloqueos del navegador.
    const whatsappWindow = window.open("about:blank", "_blank");

    try {
      const { error } = await client
        .from("rm_property_leads")
        .insert(record);

      if (error) throw error;

      const separator = "━━━━━━━━━━━━━━━━━━━━━━━━━━━━";
      const whatsappMessage = [
        "🏡 NUEVA SOLICITUD INMOBILIARIA",
        separator,
        "DATOS DE CONTACTO",
        separator,
        "Nombre: " + fullName,
        "Teléfono / WhatsApp: " + rawPhone,
        "Correo: " + email,
        "",
        separator,
        "DETALLES DE LA BÚSQUEDA",
        separator,
        ...answers.map(([question, answer], index) =>
          (index + 1) + ". " + question + ":\\n" + (answer || "Sin respuesta")
        ),
        separator,
        "Origen: Encuesta de mi perfil inmobiliario"
      ].join("\\n");

      const whatsappUrl = "https://wa.me/523221340289?text=" + encodeURIComponent(whatsappMessage);

      if (whatsappWindow) {
        whatsappWindow.location.href = whatsappUrl;
      } else {
        window.location.href = whatsappUrl;
      }

      form.reset();
      showStatus("Solicitud guardada. WhatsApp se abrió con el mensaje listo para enviar.");
    } catch (error) {
      if (whatsappWindow) whatsappWindow.close();
      console.error("No se pudo registrar la solicitud inmobiliaria.", error);
      showStatus("No pudimos enviar tu solicitud en este momento. Revisa tu conexión e inténtalo nuevamente.", true);
    } finally {
      button.disabled = false;
      button.textContent = "Enviar solicitud";
    }
  });
})();