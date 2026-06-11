<template>
  <div class="ww-signature" :class="{ 'ww-signature--signed': signedState, 'ww-signature--readonly': isReadOnly }">
    <!-- ── Header (optional) : overline + nom + badge "Signé" ───────────────── -->
    <div v-if="content?.showHeader" class="ww-signature__header">
      <div class="ww-signature__header-text">
        <span v-if="content?.headerLabel" class="ww-signature__overline">{{ content.headerLabel }}</span>
        <span v-if="content?.headerName" class="ww-signature__name">{{ content.headerName }}</span>
      </div>
      <span
        v-if="content?.showSignedBadge && signedState"
        class="ww-signature__badge"
        :style="{ backgroundColor: content?.badgeBg || '#E0F0E5', color: content?.badgeColor || '#377F36' }"
      >
        <span class="ww-signature__badge-icon" v-html="CHECK_SVG"></span>
        {{ content?.signedBadgeText || 'Signé' }}
      </span>
    </div>

    <!-- ── Zone de signature ─────────────────────────────────────────────────── -->
    <!-- Mode interactif : canvas dessinable -->
    <div
      v-if="!isReadOnly"
      class="ww-signature__pad"
      :style="padStyles"
    >
      <canvas ref="canvasRef" class="ww-signature__canvas" :style="{ height: canvasHeight }"></canvas>

      <!-- Placeholder superposé tant que vide (n'intercepte pas les évènements) -->
      <div v-if="isEmpty" class="ww-signature__placeholder" :style="{ color: content?.placeholderColor || '#A4A7BC' }">
        <span
          class="ww-signature__placeholder-icon"
          :style="{ color: content?.penIconColor || '#A4A7BC' }"
          v-html="PEN_SVG"
        ></span>
        <span class="ww-signature__placeholder-text">{{ content?.placeholderText || 'Signez ici à la souris ou au stylet' }}</span>
      </div>
    </div>

    <!-- Mode validé (local) : preview non-dessinable + pas de canvas -->
    <div
      v-else-if="validated"
      class="ww-signature__pad ww-signature__pad--validated"
      :style="padStyles"
    >
      <img
        :src="validatedDataUrl"
        class="ww-signature__validated-img"
        :style="{ maxHeight: canvasHeight }"
        alt="Signature validée"
      />
    </div>

    <!-- Mode lecture seule (depuis props) : rendu de la signature persistée -->
    <div v-else class="ww-signature__pad ww-signature__pad--readonly" :style="padStyles">
      <img
        v-if="readonlySrc"
        :src="readonlySrc"
        class="ww-signature__readonly-img"
        :style="{ maxHeight: canvasHeight }"
        alt="Signature"
      />
      <div v-else class="ww-signature__placeholder" :style="{ color: content?.placeholderColor || '#A4A7BC' }">
        <span class="ww-signature__placeholder-text">—</span>
      </div>
    </div>

    <!-- ── Pied : aide / date + actions ─────────────────────────────────────── -->
    <div class="ww-signature__footer">
      <span class="ww-signature__helper" :style="{ color: content?.helperColor || '#6A6F90' }">
        <template v-if="(signedState || validated) && formattedSignedAt">{{ (content?.signedCaptionPrefix || 'Signé le') + ' ' + formattedSignedAt }}</template>
        <template v-else>{{ content?.helperText || 'Cliquez et glissez pour tracer' }}</template>
      </span>

      <div class="ww-signature__footer-actions">
        <!-- Recommencer : visible dès qu'il y a du contenu (dessin en cours ou validé) -->
        <button
          v-if="!isReadOnly && (!isEmpty || validated)"
          type="button"
          class="ww-signature__clear-btn"
          @click="validated ? recommencerAfterValidation() : onClearClick()"
        >
          <span class="ww-signature__clear-icon" v-html="UNDO_SVG"></span>
          <span>{{ content?.clearText || 'Recommencer' }}</span>
        </button>

        <!-- Valider : visible uniquement quand pas encore validé et signature non vide -->
        <button
          v-if="!isReadOnly && !validated && !isEmpty"
          type="button"
          class="ww-signature__validate-btn"
          @click="validateSignature()"
        >
          <span class="ww-signature__validate-icon" v-html="CHECK_SVG"></span>
          <span>{{ content?.validateText || 'Valider' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import SignaturePad from 'signature_pad';

const props = defineProps({
  content: { type: Object, required: true },
  uid: { type: String, required: true },
  wwElementState: { type: Object, required: false },
});

const emit = defineEmits(['trigger-event']);

/* ── Icônes (SVG inline, pas de dépendance icônes) ───────────────────────── */
const PEN_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const UNDO_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>';
const TRASH_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>';
const CHECK_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

/* ── Variables exposées à WeWeb ──────────────────────────────────────────── */
const { setValue: setValueVar } = wwLib.wwVariable.useComponentVariable({
  uid: props.uid, name: 'value', type: 'string', defaultValue: '',
});
const { setValue: setIsEmptyVar } = wwLib.wwVariable.useComponentVariable({
  uid: props.uid, name: 'isEmpty', type: 'boolean', defaultValue: true,
});
const { setValue: setIsValidVar } = wwLib.wwVariable.useComponentVariable({
  uid: props.uid, name: 'isValid', type: 'boolean', defaultValue: true,
});
const { setValue: setSignedAtVar } = wwLib.wwVariable.useComponentVariable({
  uid: props.uid, name: 'signedAt', type: 'string', defaultValue: '',
});

/* ── État local ──────────────────────────────────────────────────────────── */
const canvasRef = ref(null);
const isEmpty = ref(true);
const signedAtIso = ref('');
const validated = ref(false);
const validatedDataUrl = ref('');
let signaturePad = null;
let resizeObserver = null;
let resizeTimer = null;

/* ── Computed ────────────────────────────────────────────────────────────── */
const isReadOnly = computed(() => props.content?.mode === 'readonly');
const canvasHeight = computed(() => props.content?.canvasHeight || '180px');
const readonlySrc = computed(() => props.content?.initialValue || '');

const signedState = computed(() =>
  isReadOnly.value ? !!readonlySrc.value : !isEmpty.value
);

const effectiveSignedAt = computed(() =>
  isReadOnly.value ? (props.content?.signedAt || '') : signedAtIso.value
);
const formattedSignedAt = computed(() => formatSignedAt(effectiveSignedAt.value));

const padStyles = computed(() => ({
  backgroundColor: props.content?.cardBg || '#FFFFFF',
  borderColor: props.content?.borderColor || '#E3E3F2',
  borderRadius: props.content?.borderRadius || '12px',
}));

/* ── Helpers ─────────────────────────────────────────────────────────────── */
function getRatio() {
  return Math.max(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 1);
}

function formatSignedAt(val) {
  if (!val) return '';
  const d = new Date(val);
  if (isNaN(d.getTime())) return val; // si non parseable, on affiche brut
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} à ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function updateEmptyState() {
  isEmpty.value = !signaturePad || signaturePad.isEmpty();
}

/* Convertit un dataURL en objet File (pour upload direct vers Xano) */
function dataUrlToFile(dataUrl, filename) {
  try {
    const [meta, b64] = dataUrl.split(',');
    const mime = (meta.match(/:(.*?);/) || [])[1] || 'image/png';
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const blob = new Blob([arr], { type: mime });
    try { return new File([blob], filename, { type: mime }); } catch (_e) { return blob; }
  } catch (_e) { return null; }
}

/* Recadre le PNG sur la zone réellement tracée (fond transparent requis) */
function getTrimmedDataUrl() {
  const canvas = canvasRef.value;
  if (!canvas) return '';
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  let img;
  try { img = ctx.getImageData(0, 0, w, h); } catch (_e) { return ''; }
  const d = img.data;
  let minX = w, minY = h, maxX = 0, maxY = 0, found = false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 10) {
        found = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (!found) return '';
  const pad = Math.round(8 * getRatio());
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad); maxY = Math.min(h - 1, maxY + pad);
  const cw = maxX - minX + 1, ch = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = cw; out.height = ch;
  out.getContext('2d').putImageData(ctx.getImageData(minX, minY, cw, ch), 0, 0);
  return out.toDataURL('image/png');
}

function exportDataUrl() {
  if (!signaturePad || signaturePad.isEmpty()) return '';
  if (props.content?.trimWhitespace) {
    const trimmed = getTrimmedDataUrl();
    if (trimmed) return trimmed;
  }
  return signaturePad.toDataURL('image/png');
}

/* Pousse l'état vers les variables WeWeb + (optionnel) déclenche un évènement */
function syncOutput(eventName) {
  const dataUrl = exportDataUrl();
  const empty = !dataUrl;
  const signedAt = empty ? '' : (signedAtIso.value || '');
  const valid = !props.content?.required || !empty;

  setValueVar(dataUrl);
  setIsEmptyVar(empty);
  setIsValidVar(valid);
  setSignedAtVar(signedAt);

  if (eventName) {
    const file = empty ? null : dataUrlToFile(dataUrl, `signature_${Date.now()}.png`);
    emit('trigger-event', { name: eventName, event: { value: dataUrl, isEmpty: empty, signedAt, file } });
  }
}

/* ── Canvas / SignaturePad ───────────────────────────────────────────────── */
function resizeCanvas() {
  const canvas = canvasRef.value;
  if (!canvas || !signaturePad) return;
  const data = signaturePad.toData();          // sauvegarde des tracés (vectoriels)
  const ratio = getRatio();
  const rect = canvas.getBoundingClientRect();
  const w = rect.width || canvas.offsetWidth || 300;
  const h = rect.height || canvas.offsetHeight || 180;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);                      // mappe les coords CSS -> backing store HiDPI
  signaturePad.clear();
  if (data && data.length) {
    try { signaturePad.fromData(data); } catch (_e) { /* noop */ }
  }
  updateEmptyState();
}

function debouncedResize() {
  if (resizeTimer) clearTimeout(resizeTimer);
  resizeTimer = setTimeout(resizeCanvas, 120);
}

function handleEndStroke() {
  const wasEmpty = isEmpty.value;
  updateEmptyState();
  if (!isEmpty.value && wasEmpty && !signedAtIso.value) {
    signedAtIso.value = new Date().toISOString();
  }
  syncOutput('onChange');
}

function initPad() {
  const canvas = canvasRef.value;
  if (!canvas) return;
  signaturePad = new SignaturePad(canvas, {
    penColor: props.content?.penColor || '#242744',
    backgroundColor: props.content?.backgroundColor || 'rgba(0,0,0,0)',
    minWidth: Number(props.content?.minWidth ?? 1),
    maxWidth: Number(props.content?.maxWidth ?? 2.5),
    velocityFilterWeight: 0.7,
  });

  // v4/v5 : addEventListener('endStroke') ; fallback v3 : onEnd
  if (typeof signaturePad.addEventListener === 'function') {
    signaturePad.addEventListener('endStroke', handleEndStroke);
  } else {
    signaturePad.onEnd = handleEndStroke;
  }

  resizeCanvas();

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(debouncedResize);
    resizeObserver.observe(canvas);
  } else if (typeof window !== 'undefined') {
    window.addEventListener('resize', debouncedResize);
  }

  updateEmptyState();
  syncOutput(null); // initialise les variables WeWeb (vide au départ)
}

function teardownPad() {
  if (signaturePad) {
    try {
      if (typeof signaturePad.removeEventListener === 'function') {
        signaturePad.removeEventListener('endStroke', handleEndStroke);
      }
      if (typeof signaturePad.off === 'function') signaturePad.off();
    } catch (_e) { /* noop */ }
    signaturePad = null;
  }
  if (resizeObserver) { resizeObserver.disconnect(); resizeObserver = null; }
  if (typeof window !== 'undefined') window.removeEventListener('resize', debouncedResize);
  if (resizeTimer) { clearTimeout(resizeTimer); resizeTimer = null; }
}

/* ── Actions publiques (exposées aux workflows WeWeb) ────────────────────── */
function clearSignature() {
  if (signaturePad) signaturePad.clear();
  signedAtIso.value = '';
  updateEmptyState();
  setValueVar('');
  setIsEmptyVar(true);
  setIsValidVar(!props.content?.required);
  setSignedAtVar('');
  emit('trigger-event', { name: 'onClear', event: {} });
}

function onClearClick() {
  if (isEmpty.value) return;
  clearSignature();
}

/* Valide la signature : fige l'image PNG, passe en mode preview non-dessinable */
function validateSignature() {
  if (!signaturePad || signaturePad.isEmpty()) return;
  const dataUrl = exportDataUrl();
  if (!dataUrl) return;
  validatedDataUrl.value = dataUrl;
  validated.value = true;
  syncOutput('onValidate');
}

/* Recommencer depuis l'état validé : repasse en mode dessin et efface */
function recommencerAfterValidation() {
  validated.value = false;
  validatedDataUrl.value = '';
  clearSignature();
}

/* Force l'export et déclenche onChange (utile avant la soumission du formulaire) */
function exportSignature() {
  updateEmptyState();
  syncOutput('onChange');
}

function getDataUrl() {
  return exportDataUrl();
}

/* Dispatch générique d'action WeWeb (par sécurité, en plus des méthodes nommées) */
function handleAction(action) {
  if (action?.name === 'clearSignature') clearSignature();
  if (action?.name === 'exportSignature') exportSignature();
}

/* ── Réactivité des propriétés d'édition ─────────────────────────────────── */
watch(
  () => [props.content?.penColor, props.content?.minWidth, props.content?.maxWidth, props.content?.backgroundColor],
  () => {
    if (!signaturePad) return;
    signaturePad.penColor = props.content?.penColor || '#242744';
    signaturePad.minWidth = Number(props.content?.minWidth ?? 1);
    signaturePad.maxWidth = Number(props.content?.maxWidth ?? 2.5);
    signaturePad.backgroundColor = props.content?.backgroundColor || 'rgba(0,0,0,0)';
  }
);

// Bascule lecture seule <-> interactif (le v-if recrée le canvas)
watch(isReadOnly, async (ro) => {
  teardownPad();
  await nextTick();
  if (!ro) initPad();
});

/* ── Cycle de vie ────────────────────────────────────────────────────────── */
onMounted(async () => {
  await nextTick();
  if (!isReadOnly.value) initPad();
});

onBeforeUnmount(teardownPad);

defineExpose({ clearSignature, exportSignature, validateSignature, recommencerAfterValidation, getDataUrl, handleAction, isEmpty: () => isEmpty.value, isValidated: () => validated.value });
</script>

<style scoped>
.ww-signature {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

/* ── Header ──────────────────────────────────────────────────────────────── */
.ww-signature__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.ww-signature__header-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.ww-signature__overline {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #6A6F90;
}
.ww-signature__name {
  font-size: 15px;
  font-weight: 600;
  color: #242744;
}
.ww-signature__badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  padding: 4px 10px;
  border-radius: 9999px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
}
.ww-signature__badge-icon {
  display: inline-flex;
  width: 13px;
  height: 13px;
}
.ww-signature__badge-icon :deep(svg) { width: 100%; height: 100%; }

/* ── Zone signature ──────────────────────────────────────────────────────── */
.ww-signature__pad {
  position: relative;
  width: 100%;
  border: 1px solid #E3E3F2;
  overflow: hidden;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
  margin-bottom: 0;
}
.ww-signature__pad:focus-within {
  border-color: #7867FE;
  box-shadow: 0 0 0 3px rgba(120, 103, 254, 0.12);
}
.ww-signature--signed .ww-signature__pad {
  border-color: #C9E4D2;
}
.ww-signature__canvas {
  display: block;
  width: 100%;
  touch-action: none;       /* empêche le scroll de la page pendant la signature */
  -webkit-user-select: none;
  user-select: none;
  cursor: crosshair;
}
.ww-signature__pad--readonly {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  min-height: 80px;
}
.ww-signature__readonly-img {
  max-width: 100%;
  object-fit: contain;
}

/* ── Placeholder ─────────────────────────────────────────────────────────── */
.ww-signature__placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  pointer-events: none;     /* laisse passer le tracé vers le canvas */
  text-align: center;
}
.ww-signature__placeholder-icon {
  display: inline-flex;
  width: 26px;
  height: 26px;
  opacity: 0.85;
}
.ww-signature__placeholder-icon :deep(svg) { width: 100%; height: 100%; }
.ww-signature__placeholder-text {
  font-size: 13px;
  font-weight: 500;
}

/* ── Pied ────────────────────────────────────────────────────────────────── */
.ww-signature__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 10px;
  margin-top: 2px;
}
.ww-signature__footer-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.ww-signature__helper {
  font-size: 12px;
  font-weight: 400;
  line-height: 1.4;
}
.ww-signature__clear-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  padding: 7px 12px;
  border: 1px solid #E3E3F2;
  border-radius: 9px;
  background-color: #FFFFFF;
  color: #565588;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease, opacity 0.18s ease;
}
.ww-signature__clear-btn:hover:not(:disabled) {
  background-color: #F7F7F8;
  border-color: #D5D6E3;
  color: #242744;
}
.ww-signature__clear-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.ww-signature__clear-btn:focus-visible {
  outline: 2px solid #7867FE;
  outline-offset: 2px;
}
.ww-signature__clear-icon {
  display: inline-flex;
  width: 15px;
  height: 15px;
}
.ww-signature__clear-icon :deep(svg) { width: 100%; height: 100%; }

/* ── Mode validé ─────────────────────────────────────────────────────────── */
.ww-signature__pad--validated {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  min-height: 80px;
  background-color: #FAFAFA;
}
.ww-signature__validated-img {
  max-width: 100%;
  object-fit: contain;
  display: block;
}

/* ── Bouton Valider ──────────────────────────────────────────────────────── */
.ww-signature__validate-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  padding: 7px 14px;
  border: none;
  border-radius: 9px;
  background-color: #7867FE;
  color: #FFFFFF;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.18s ease, opacity 0.18s ease, box-shadow 0.18s ease;
}
.ww-signature__validate-btn:hover {
  background-color: #6655EE;
  box-shadow: 0 2px 8px rgba(120, 103, 254, 0.28);
}
.ww-signature__validate-btn:active {
  background-color: #5544DD;
}
.ww-signature__validate-btn:focus-visible {
  outline: 2px solid #7867FE;
  outline-offset: 2px;
}
.ww-signature__validate-icon {
  display: inline-flex;
  width: 15px;
  height: 15px;
}
.ww-signature__validate-icon :deep(svg) { width: 100%; height: 100%; }
</style>
