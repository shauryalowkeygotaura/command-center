const box = document.getElementById("keys");
const msg = document.getElementById("msg");

chrome.storage.local.get("groqKeys").then(({ groqKeys }) => { box.value = groqKeys || ""; });

document.getElementById("save").addEventListener("click", async () => {
  const keys = [...new Set(box.value.split(/[\s,]+/).filter((k) => k.startsWith("gsk_")))];
  await chrome.storage.local.set({ groqKeys: keys.join("\n") });
  box.value = keys.join("\n");
  msg.textContent = keys.length ? `saved ${keys.length} key(s)` : "no gsk_ keys found";
});
