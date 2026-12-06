document.querySelector("#unsubscribe").addEventListener("click", async (e) => {
  e.target.disabled = true;
  try {
    const r = await fetch(location.pathname, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    if (!r.ok) throw Error("Please retry.");
    document.querySelector("#result").textContent =
      "Your partnership email preference has been saved.";
  } catch {
    document.querySelector("#result").textContent =
      "Could not save your preference. Please retry.";
    e.target.disabled = false;
  }
});
