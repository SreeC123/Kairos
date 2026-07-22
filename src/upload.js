async function uploadReport(dashboardUrl, apiKey, project, report) {
  const res = await fetch(`${dashboardUrl.replace(/\/$/, "")}/api/runs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(apiKey ? { "x-api-key": apiKey } : {}),
    },
    body: JSON.stringify({ project, ...report }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Dashboard responded ${res.status}: ${body}`);
  }
  return res.json();
}

module.exports = { uploadReport };
