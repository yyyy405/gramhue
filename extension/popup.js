// ポップアップからStudyを開き、品詞の表示色と拡張全体の状態を設定する。
document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("open-study-btn");
  btn.addEventListener("click", () => {
    chrome.tabs.create({ url: "study/study.html" });
  });

  // ボタンのdata-groupを、品詞グループごとの設定キーとして使う。
  const groups = [...document.querySelectorAll(".category")].map(button => button.dataset.group);
  const defaults = Object.fromEntries(groups.map(group => [group, true]));
  const defaultColors = {
    noun: "#255f90", verb: "#9a4549", adj: "#2c704e",
    adv: "#70509a", adp: "#9a5d2d", conj: "#846c28",
    det: "#536273", intj: "#914d73"
  };
  const choices = [
    ["青", "#255f90"], ["赤", "#9a4549"], ["緑", "#2c704e"],
    ["紫", "#70509a"], ["オレンジ", "#9a5d2d"], ["黄土", "#846c28"],
    ["グレー", "#536273"], ["青緑", "#2c7074"], ["ピンク", "#914d73"]
  ];
  const categoryButtons = [...document.querySelectorAll(".category")];
  const toggle = document.getElementById("extension-toggle");
  const palette = document.getElementById("palette");
  const swatches = document.getElementById("swatches");
  let enabled = { ...defaults };
  let colors = { ...defaultColors };
  let activeGroup = null;

  // 現在の設定を、ボタンの色とパレットの開閉・選択状態に反映する。
  function render() {
    categoryButtons.forEach(button => {
      const group = button.dataset.group;
      button.style.color = enabled[group] === false ? "#344054" : colors[group];
      button.dataset.colorOff = String(enabled[group] === false);
      button.setAttribute("aria-expanded", String(activeGroup === group));
      button.title = "クリックして色を選択";
    });
    palette.hidden = !activeGroup;
    if (!activeGroup) return;
    document.getElementById("palette-title").textContent = `${categoryButtons.find(button => button.dataset.group === activeGroup).textContent}の色`;
    [...swatches.children].forEach(button => {
      button.setAttribute("aria-pressed", String(enabled[activeGroup] !== false && button.dataset.color === colors[activeGroup]));
    });
    document.getElementById("no-color").setAttribute("aria-pressed", String(enabled[activeGroup] === false));
  }

  // 色見本を作成する。色が選ばれたグループは色分けも有効にする。
  choices.forEach(([name, color]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "swatch";
    button.dataset.color = color;
    button.style.setProperty("--swatch", color);
    button.setAttribute("aria-label", name);
    button.addEventListener("click", () => {
      colors[activeGroup] = color;
      enabled[activeGroup] = true;
      chrome.storage.local.set({ posColorSelections: colors, posColorEnabled: enabled }, render);
    });
    swatches.append(button);
  });

  // 通常は保存済みの設定を使い、新しいグループなどには既定値を補う。
  chrome.storage.local.get({ posColorEnabled: defaults, posColorSelections: defaultColors, extensionEnabled: true }, ({ posColorEnabled, posColorSelections, extensionEnabled }) => {
    toggle.checked = extensionEnabled;
    enabled = { ...defaults, ...posColorEnabled };
    colors = { ...defaultColors, ...posColorSelections };
    render();
  });

  // 全体スイッチは読み込み時に参照されるため、保存後に現在のタブを再読み込みする。
  toggle.addEventListener("change", () => {
    chrome.storage.local.set({ extensionEnabled: toggle.checked }, () => chrome.tabs.reload());
  });

  categoryButtons.forEach(button => button.addEventListener("click", () => {
    activeGroup = activeGroup === button.dataset.group ? null : button.dataset.group;
    render();
  }));

  // 品詞ごとの色分けを一括で切り替える。
  function setAll(value) {
    enabled = Object.fromEntries(groups.map(group => [group, value]));
    chrome.storage.local.set({ posColorEnabled: enabled }, render);
  }
  document.getElementById("all-on").addEventListener("click", () => setAll(true));
  document.getElementById("all-off").addEventListener("click", () => setAll(false));
  document.getElementById("no-color").addEventListener("click", () => {
    enabled[activeGroup] = false;
    chrome.storage.local.set({ posColorEnabled: enabled }, render);
  });
  document.getElementById("reset-colors").addEventListener("click", () => {
    colors = { ...defaultColors };
    chrome.storage.local.set({ posColorSelections: colors }, render);
  });
});
