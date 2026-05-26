function showTab(tabName, button) {
  if (!tabName) return;
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.style.display = tab.id === tabName ? "block" : "none";
  });
  document.querySelectorAll(".tab-button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });
  localStorage.setItem("naeStoreOrderTab", tabName);
}

document.addEventListener("DOMContentLoaded", () => {
  const savedTab = localStorage.getItem("naeStoreOrderTab");
  const targetTab = savedTab || null;
  const defaultTab = targetTab
    ? document.querySelector(`.tab-button[data-tab='${targetTab}']`)
    : null;
  if (defaultTab) {
    showTab(targetTab, defaultTab);
    return;
  }
  const firstTabButton = document.querySelector(".tab-button");
  if (firstTabButton) {
    showTab(firstTabButton.dataset.tab, firstTabButton);
  }
});
