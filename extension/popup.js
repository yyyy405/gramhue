document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("open-study-btn");
  btn.addEventListener("click", () => {
    chrome.tabs.create({ url: "study/study.html" });
  });

  const groups = [...document.querySelectorAll(".category")].map(button => button.dataset.group);
  const defaults = Object.fromEntries(groups.map(group => [group, true]));
  const categoryButtons = [...document.querySelectorAll(".category")];

  function render(enabled) {
    categoryButtons.forEach(button => {
      const isEnabled = enabled[button.dataset.group] !== false;
      button.setAttribute("aria-pressed", String(isEnabled));
      button.title = isEnabled ? "クリックして色をオフ" : "クリックして色をオン";
    });
  }

  chrome.storage.local.get({ posColorEnabled: defaults }, ({ posColorEnabled }) => {
    render({ ...defaults, ...posColorEnabled });
  });

  categoryButtons.forEach(button => button.addEventListener("click", () => {
    chrome.storage.local.get({ posColorEnabled: defaults }, ({ posColorEnabled }) => {
      const updated = { ...defaults, ...posColorEnabled };
      const group = button.dataset.group;
      updated[group] = updated[group] === false;
      chrome.storage.local.set({ posColorEnabled: updated }, () => render(updated));
    });
  }));

  function setAll(enabled) {
    const updated = Object.fromEntries(groups.map(group => [group, enabled]));
    chrome.storage.local.set({ posColorEnabled: updated }, () => render(updated));
  }
  document.getElementById("all-on").addEventListener("click", () => setAll(true));
  document.getElementById("all-off").addEventListener("click", () => setAll(false));
});
