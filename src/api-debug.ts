
export async function testApi() {
  try {
    const res = await fetch("/api/health");
    const data = await res.json();
    return { success: true, data };
  } catch (e) {
    return { success: false, error: String(e) };
  }
}

export async function testCheck() {
  try {
    const res = await fetch("/api/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dateNaissance: "2007-08-04", fileId: "3s1" })
    });
    if (res.ok) {
        const data = await res.json();
        return { success: true, data };
    } else {
        const text = await res.text();
        return { success: false, status: res.status, text };
    }
  } catch (e) {
    return { success: false, error: String(e) };
  }
}
