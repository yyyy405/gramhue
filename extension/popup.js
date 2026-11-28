// ポップアップからStudyを開き、拡張全体と品詞ごとの色分けを切り替える。
document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("open-study-btn");
  btn.addEventListener("click", () => {
    chrome.tabs.create({ url: "study/study.html" });
  });

  const extensionToggle = document.getElementById("extension-toggle");
  // 保存されている全体スイッチの状態を、ボタンの見た目と読み上げ用の属性に反映する。
  function renderExtensionToggle(enabled) {
    extensionToggle.dataset.enabled = String(enabled);
    extensionToggle.setAttribute("aria-pressed", String(enabled));
    extensionToggle.textContent = `拡張機能：${enabled ? "ON" : "OFF"}`;
  }
  chrome.storage.local.get({ extensionEnabled: true }, ({ extensionEnabled }) => renderExtensionToggle(extensionEnabled !== false));
  extensionToggle.addEventListener("click", () => {
    chrome.storage.local.get({ extensionEnabled: true }, ({ extensionEnabled }) => {
      chrome.storage.local.set({ extensionEnabled: extensionEnabled === false });
    });
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.extensionEnabled) {
      renderExtensionToggle(changes.extensionEnabled.newValue !== false);
    }
  });

  // 各ボタンのdata-groupを、品詞ごとの色分け設定のキーとして使う。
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

  // 品詞ごとの色分け設定を一括で切り替える。
  function setAll(enabled) {
    const updated = Object.fromEntries(groups.map(group => [group, enabled]));
    chrome.storage.local.set({ posColorEnabled: updated }, () => render(updated));
  }
  document.getElementById("all-on").addEventListener("click", () => setAll(true));
  document.getElementById("all-off").addEventListener("click", () => setAll(false));
});
