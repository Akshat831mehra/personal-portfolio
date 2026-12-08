
export default async (request) => {
  if (request.method !== "POST") {
    return Response.json(
      { success: false, message: "Method not allowed" },
      { status: 405 }
    );
  }

  try {
    const data = await request.json();

    const name = String(data.name || "").trim();
    const email = String(data.email || "").trim();
    const message = String(data.message || "").trim();

    if (data._honey) {
      return Response.json({ success: true });
    }

    if (
      !name || name.length > 80 ||
      !email || email.length > 120 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !message || message.length > 2000
    ) {
      return Response.json(
        { success: false, message: "Invalid form data" },
        { status: 400 }
      );
    }

    const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
    const token = process.env.CONTACT_FORM_TOKEN;

    if (!scriptUrl || !token) {
      throw new Error("Contact integration is not configured");
    }

    const response = await fetch(scriptUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name,
        email,
        message,
        token
      }),
      redirect: "follow"
    });

    const responseText = await response.text();

    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      throw new Error("Google Apps Script returned an invalid response");
    }

    if (!response.ok || result.success !== true) {
      throw new Error(
        result.message || "Unable to save your message"
      );
    }

    return Response.json({
      success: true,
      sheetSaved: result.sheetSaved,
      emailSent: result.emailSent
    });

  } catch (error) {
    console.error("Contact function error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to submit your message. Please try again."
      },
      { status: 502 }
    );
  }
};

