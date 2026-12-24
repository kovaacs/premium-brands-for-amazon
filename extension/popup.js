(() => {
  const api = globalThis.browser ?? globalThis.chrome;
  const access = { origins: ["https://www.amazon.de/*"] };
  const status = document.getElementById("status");
  const button = document.getElementById("allow");

  const showAllowed = () => {
    status.textContent = "The Premium Brands filter is on for amazon.de.";
    button.hidden = true;
  };

  button.addEventListener("click", async () => {
    // Must be the first call: browsers only show the dialog as a direct result of a click.
    if (!(await api.permissions.request(access))) {
      status.textContent = "Access wasn't allowed. You can change it in your browser's extension settings.";
      return;
    }
    showAllowed();
    const [tab] = await api.tabs.query({ active: true, currentWindow: true });
    if (tab?.url?.startsWith("https://www.amazon.de/")) await api.tabs.reload(tab.id);
  });

  api.permissions.contains(access).then((allowed) => allowed && showAllowed());
})();
