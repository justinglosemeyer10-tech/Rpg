document.getElementById("refresh").addEventListener("click", () => {
  const url = new URL(location.href);
  url.searchParams.set("v", Date.now());
  location.replace(url.href);
});
