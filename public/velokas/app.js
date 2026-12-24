"use strict";

const latest = "https://api.caamaann.io/api/v1/app/releases/latest";
const place = document.getElementById("release");

function element(tag, text, properties) {
  return Object.assign(document.createElement(tag), { textContent: text }, properties);
}

/** The version released to every store, or null while there is none. */
async function release() {
  const response = await fetch(latest);
  if (response.status === 204) return null;
  if (!response.ok) throw new Error(`status ${response.status}`);
  const { manifest } = await response.json();
  const bytes = Uint8Array.from(
    atob(manifest.replaceAll("-", "+").replaceAll("_", "/")),
    (character) => character.charCodeAt(0),
  );
  const found = JSON.parse(new TextDecoder().decode(bytes));
  // Never offer a link that is not an https download, or a hash nobody can compare.
  if (
    new URL(found.apk_url).protocol !== "https:" ||
    !/^[0-9a-f]{64}$/.test(found.sha256) ||
    !(found.size_bytes > 0) ||
    typeof found.version_name !== "string"
  )
    throw new Error("unexpected release");
  return found;
}

function show(found) {
  const facts = document.createElement("dl");
  const size = (found.size_bytes / 1024 / 1024).toLocaleString("id-ID", {
    maximumFractionDigits: 1,
  });
  for (const [name, value] of [
    ["Versi", found.version_name],
    ["Ukuran", `${size} MB`],
    ["Android minimum", "Android 10"],
  ])
    facts.append(element("dt", name), element("dd", value));
  place.replaceChildren(
    element("a", "Unduh APK", { className: "button", href: found.apk_url }),
    facts,
  );
  const file = new URL(found.apk_url).pathname.split("/").pop();
  document.getElementById("command").textContent =
    `certutil -hashfile ${file} SHA256`;
  document.getElementById("sha256").textContent = found.sha256;
  document.getElementById("check").hidden = false;
}

async function load() {
  place.replaceChildren(element("p", "Memuat versi terbaru…"));
  try {
    const found = await release();
    if (found) show(found);
    else place.replaceChildren(element("p", "Belum ada versi yang bisa diunduh."));
  } catch {
    place.replaceChildren(
      element("p", "Aplikasi belum bisa diunduh saat ini. Periksa internet Anda, lalu coba lagi."),
      element("button", "Coba lagi", { type: "button", className: "outline", onclick: load }),
    );
  }
}

const copy = document.getElementById("copy");
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(document.getElementById("sha256").textContent);
    copy.textContent = "Tersalin";
  } catch {
    copy.textContent = "Tidak bisa menyalin. Pilih teksnya, lalu salin.";
  }
};

// Android tablets leave out "Mobile". The QR code is for opening this page on one, so there it is not needed.
document.getElementById("qr").hidden = /Android(?!.*Mobile)/.test(navigator.userAgent);
void load();
