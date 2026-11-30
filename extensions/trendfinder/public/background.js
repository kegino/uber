chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => {
    console.error("TrendFinder: falha ao configurar o side panel:", error);
  });
