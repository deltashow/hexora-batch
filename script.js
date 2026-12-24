const imagesInput = document.getElementById("imagesInput");
const logoInput = document.getElementById("logoInput");
const badgeTextInput = document.getElementById("badgeText");
const removeBlackBgInput = document.getElementById("removeBlackBg");
const badgeOpacityInput = document.getElementById("badgeOpacity");
const scaleLandscapeInput = document.getElementById("scaleLandscape");
const scalePortraitInput = document.getElementById("scalePortrait");
const badgePositionInput = document.getElementById("badgePosition");

const opacityVal = document.getElementById("opacityVal");
const scaleLandscapeVal = document.getElementById("scaleLandscapeVal");
const scalePortraitVal = document.getElementById("scalePortraitVal");

const processBtn = document.getElementById("processBtn");
const downloadZipBtn = document.getElementById("downloadZipBtn");
const clearBtn = document.getElementById("clearBtn");
const statusBadge = document.getElementById("statusBadge");

const progressWrap = document.getElementById("progressWrap");
const progressBar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");

const emptyState = document.getElementById("emptyState");
const previewGrid = document.getElementById("previewGrid");

const previewModal = document.getElementById("previewModal");
const modalImg = document.getElementById("modalImg");
const modalName = document.getElementById("modalName");
const modalDownload = document.getElementById("modalDownload");
const closeModalBtn = document.getElementById("closeModalBtn");

let uploadedFiles = []; // { file, name, thumbUrl, processedBlob, processedUrl }
let logoImage = new Image();
let logoLoaded = false;

// تحميل اللوجو الافتراضي من نفس المجلد (logo.png)
logoImage.crossOrigin = "anonymous";
logoImage.onload = () => {
  logoLoaded = true;
};
logoImage.onerror = () => {
  logoLoaded = false;
  console.warn("لم يتم العثور على logo.png بجانب الملف — يمكنك رفع اللوجو من القائمة.");
};
logoImage.src = "logo.png";

// تحديث قيم السلايدر
badgeOpacityInput.addEventListener("input", () => {
  opacityVal.textContent = `${badgeOpacityInput.value}%`;
});
scaleLandscapeInput.addEventListener("input", () => {
  scaleLandscapeVal.textContent = `${scaleLandscapeInput.value}%`;
});
scalePortraitInput.addEventListener("input", () => {
  scalePortraitVal.textContent = `${scalePortraitInput.value}%`;
});

// رفع لوجو مخصص
logoInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      logoImage = img;
      logoLoaded = true;
      statusBadge.textContent = "تم تحديث اللوجو";
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

// رفع الصور
imagesInput.addEventListener("change", (e) => {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;

  emptyState.hidden = true;
  files.forEach((file) => {
    const url = URL.createObjectURL(file);
    const item = {
      file,
      name: file.name,
      origUrl: url,
      processedBlob: null,
      processedUrl: null,
      cardEl: null,
      imgEl: null,
      statusEl: null,
    };
    createCard(item);
    uploadedFiles.push(item);
  });

  processBtn.disabled = false;
  clearBtn.disabled = false;
  downloadZipBtn.disabled = true;
  statusBadge.textContent = `تم تحميل ${uploadedFiles.length} صورة`;
  imagesInput.value = "";
});

function createCard(item) {
  const card = document.createElement("div");
  card.className = "card";

  const img = document.createElement("img");
  img.src = item.origUrl;
  img.alt = item.name;
  img.addEventListener("click", () => openModal(item));

  const info = document.createElement("div");
  info.className = "card-info";

  const name = document.createElement("span");
  name.className = "card-name";
  name.textContent = item.name;

  const status = document.createElement("span");
  status.className = "card-status";
  status.textContent = "جاهز";

  info.append(name, status);
  card.append(img, info);
  previewGrid.appendChild(card);

  item.cardEl = card;
  item.imgEl = img;
  item.statusEl = status;
}

function openModal(item) {
  const targetUrl = item.processedUrl || item.origUrl;
  modalImg.src = targetUrl;
  modalName.textContent = item.name;
  modalDownload.href = targetUrl;
  modalDownload.download = buildOutputName(item.name);
  previewModal.hidden = false;
}

closeModalBtn.addEventListener("click", () => (previewModal.hidden = true));
previewModal.addEventListener("click", (e) => {
  if (e.target === previewModal) previewModal.hidden = true;
});

function buildOutputName(origName) {
  const dot = origName.lastIndexOf(".");
  if (dot === -1) return `${origName}_hexora.jpg`;
  return `${origName.slice(0, dot)}_hexora.jpg`;
}

// تجهيز نسخة مفرغة من اللوجو عند تفعيل إزالة الخلفية السوداء
function getCleanLogoCanvas() {
  if (!logoLoaded) return null;
  const off = document.createElement("canvas");
  off.width = logoImage.naturalWidth || logoImage.width;
  off.height = logoImage.naturalHeight || logoImage.height;
  const octx = off.getContext("2d");
  octx.drawImage(logoImage, 0, 0);

  if (removeBlackBgInput.checked) {
    const imgData = octx.getImageData(0, 0, off.width, off.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      // إزالة اللون الأسود والرمادي الداكن جداً
      if (r < 28 && g < 28 && b < 28) {
        d[i + 3] = 0;
      }
    }
    octx.putImageData(imgData, 0, 0);
  }
  return off;
}

// رسم الشارة الذكية على الصورة
function stampImage(file, cleanLogo) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");

      // رسم الصورة الأصلية
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // تحديد ما إذا كانت الصورة طولية أو عرضية
      const isPortrait = canvas.height > canvas.width;
      const scalePct = isPortrait
        ? Number(scalePortraitInput.value) / 100
        : Number(scaleLandscapeInput.value) / 100;

      const badgeW = Math.round(canvas.width * scalePct);
      const badgeH = Math.round(badgeW * 0.34);
      const margin = Math.round(Math.min(canvas.width, canvas.height) * 0.025);

      const pos = badgePositionInput.value;
      let x = margin;
      let y = canvas.height - badgeH - margin;
      if (pos === "bottom-right") {
        x = canvas.width - badgeW - margin;
        y = canvas.height - badgeH - margin;
      } else if (pos === "top-left") {
        x = margin;
        y = margin;
      } else if (pos === "top-right") {
        x = canvas.width - badgeW - margin;
        y = margin;
      }

      // رسم خلفية الشارة الدائرية
      ctx.save();
      ctx.globalAlpha = Number(badgeOpacityInput.value) / 100;
      ctx.fillStyle = "#4a4a4a";
      const r = badgeH * 0.45;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + badgeW - r, y);
      ctx.quadraticCurveTo(x + badgeW, y, x + badgeW, y + r);
      ctx.lineTo(x + badgeW, y + badgeH - r);
      ctx.quadraticCurveTo(x + badgeW, y + badgeH, x + badgeW - r, y + badgeH);
      ctx.lineTo(x, y + badgeH);
      ctx.closePath();
      ctx.fill();

      // رسم اللوجو المرفوع
      const logoAreaW = badgeW * 0.38;
      const pad = badgeH * 0.1;
      if (cleanLogo) {
        const ratio = Math.min(
          (logoAreaW - pad * 2) / cleanLogo.width,
          (badgeH - pad * 2) / cleanLogo.height
        );
        const lw = cleanLogo.width * ratio;
        const lh = cleanLogo.height * ratio;
        const lx = x + (logoAreaW - lw) / 2;
        const ly = y + (badgeH - lh) / 2;
        ctx.drawImage(cleanLogo, lx, ly, lw, lh);
      }

      // الخط الفاصل الأبيض
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(2, badgeH * 0.03);
      ctx.beginPath();
      ctx.moveTo(x + logoAreaW, y + badgeH * 0.18);
      ctx.lineTo(x + logoAreaW, y + badgeH * 0.82);
      ctx.stroke();

      // النص (@Hexora Team)
      const text = badgeTextInput.value.trim() || "@Hexora Team";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const fontSize = Math.max(12, Math.round(badgeH * 0.27));
      ctx.font = `700 ${fontSize}px "Segoe UI", Arial, sans-serif`;
      ctx.fillText(text, x + logoAreaW + badgeW * 0.05, y + badgeH / 2);

      ctx.restore();
      URL.revokeObjectURL(url);

      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("فشل تصدير الصورة"));
        },
        "image/jpeg",
        0.92
      );
    };
    img.onerror = reject;
    img.src = url;
  });
}

// المعالجة الجماعية
processBtn.addEventListener("click", async () => {
  if (!uploadedFiles.length) return;

  processBtn.disabled = true;
  downloadZipBtn.disabled = true;
  progressWrap.hidden = false;
  statusBadge.textContent = "جاري المعالجة...";

  const cleanLogo = getCleanLogoCanvas();
  let done = 0;
  const total = uploadedFiles.length;

  for (const item of uploadedFiles) {
    try {
      const blob = await stampImage(item.file, cleanLogo);
      if (item.processedUrl) URL.revokeObjectURL(item.processedUrl);
      item.processedBlob = blob;
      item.processedUrl = URL.createObjectURL(blob);
      item.imgEl.src = item.processedUrl;
      item.statusEl.textContent = "تم ✓";
    } catch (err) {
      item.statusEl.textContent = "خطأ";
      console.error(err);
    }

    done++;
    const pct = Math.round((done / total) * 100);
    progressBar.style.width = `${pct}%`;
    progressText.textContent = `${done} / ${total}`;

    // إتاحة فرصة للمتصفح لتحديث الواجهة
    await new Promise((r) => setTimeout(r, 0));
  }

  processBtn.disabled = false;
  downloadZipBtn.disabled = false;
  statusBadge.textContent = `اكتملت معالجة ${total} صورة`;
});

// تحميل الكل كملف ZIP
downloadZipBtn.addEventListener("click", async () => {
  const readyItems = uploadedFiles.filter((i) => i.processedBlob);
  if (!readyItems.length) return;

  downloadZipBtn.disabled = true;
  statusBadge.textContent = "جاري إنشاء ملف ZIP...";

  if (typeof JSZip !== "undefined") {
    const zip = new JSZip();
    readyItems.forEach((item) => {
      zip.file(buildOutputName(item.name), item.processedBlob);
    });
    const content = await zip.generateAsync({ type: "blob" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(content);
    a.download = "hexora_stamped_photos.zip";
    a.click();
    URL.revokeObjectURL(a.href);
  } else {
    // بديل في حالة عدم توفر مكتبة JSZip
    for (const item of readyItems) {
      const a = document.createElement("a");
      a.href = item.processedUrl;
      a.download = buildOutputName(item.name);
      a.click();
      await new Promise((r) => setTimeout(r, 150));
    }
  }

  downloadZipBtn.disabled = false;
  statusBadge.textContent = "تم تحميل الملف بنجاح";
});

// مسح القائمة
clearBtn.addEventListener("click", () => {
  uploadedFiles.forEach((i) => {
    URL.revokeObjectURL(i.origUrl);
    if (i.processedUrl) URL.revokeObjectURL(i.processedUrl);
  });
  uploadedFiles = [];
  previewGrid.innerHTML = "";
  emptyState.hidden = false;
  processBtn.disabled = true;
  downloadZipBtn.disabled = true;
  clearBtn.disabled = true;
  progressWrap.hidden = true;
  progressBar.style.width = "0%";
  statusBadge.textContent = "جاهز للاستخدام";
});
