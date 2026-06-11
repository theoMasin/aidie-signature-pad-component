module.exports = {
  editor: {
    label: {
      en: "Signature Pad",
      fr: "Pad de signature",
    },
    icon: "edit",
  },

  /* ──────────────────────────── Trigger Events ──────────────────────────── */
  triggerEvents: [
    {
      name: "onChange",
      label: { en: "On change", fr: "Au changement" },
      event: { value: "", isEmpty: true, signedAt: "", file: null },
      default: true,
    },
    {
      name: "onClear",
      label: { en: "On clear", fr: "À l'effacement" },
      event: {},
    },
    {
      name: "onValidate",
      label: { en: "On validate", fr: "À la validation" },
      event: { value: "", isEmpty: false, signedAt: "", file: null },
    },
  ],

  /* ──────────────────────────── Component Actions ───────────────────────── */
  actions: [
    {
      name: "clearSignature",
      label: { en: "Clear signature", fr: "Effacer la signature" },
    },
    {
      name: "exportSignature",
      label: { en: "Export signature", fr: "Exporter la signature" },
    },
    {
      name: "validateSignature",
      label: { en: "Validate signature", fr: "Valider la signature" },
    },
    {
      name: "recommencerAfterValidation",
      label: { en: "Reset after validation", fr: "Recommencer après validation" },
    },
  ],

  /* ──────────────────────────── Exposed Variables ───────────────────────── */
  variables: [
    {
      name: "value",
      value: "value",
      type: "string",
      defaultValue: "",
      label: { en: "Signature (PNG dataURL)", fr: "Signature (dataURL PNG)" },
    },
    {
      name: "isEmpty",
      value: "isEmpty",
      type: "boolean",
      defaultValue: true,
      label: { en: "Is empty", fr: "Est vide" },
    },
    {
      name: "isValid",
      value: "isValid",
      type: "boolean",
      defaultValue: true,
      label: { en: "Is valid", fr: "Est valide" },
    },
    {
      name: "signedAt",
      value: "signedAt",
      type: "string",
      defaultValue: "",
      label: { en: "Signed at (ISO)", fr: "Signé le (ISO)" },
    },
  ],

  /* ──────────────────────────── Properties ──────────────────────────────── */
  properties: {
    /* ── Comportement ─────────────────────────────────────────────────────── */
    mode: {
      label: { en: "Mode", fr: "Mode" },
      type: "TextSelect",
      options: {
        options: [
          { value: "sign", label: { en: "Sign (interactive)", fr: "Signature (interactif)" } },
          { value: "readonly", label: { en: "Read only (display)", fr: "Lecture seule (affichage)" } },
        ],
      },
      bindable: true,
      defaultValue: "sign",
      section: "settings",
    },
    initialValue: {
      label: { en: "Initial signature (dataURL)", fr: "Signature initiale (dataURL)" },
      type: "Text",
      bindable: true,
      defaultValue: "",
      section: "settings",
    },
    signedAt: {
      label: { en: "Signed at (read only)", fr: "Signé le (lecture seule)" },
      type: "Text",
      bindable: true,
      defaultValue: "",
      section: "settings",
    },
    required: {
      label: { en: "Required", fr: "Requis" },
      type: "OnOff",
      bindable: true,
      defaultValue: false,
      section: "settings",
    },
    trimWhitespace: {
      label: { en: "Trim whitespace on export", fr: "Recadrer à l'export" },
      type: "OnOff",
      bindable: true,
      defaultValue: false,
      section: "settings",
    },
    penColor: {
      label: { en: "Pen color", fr: "Couleur du stylo" },
      type: "Color",
      bindable: true,
      defaultValue: "#242744",
      section: "settings",
    },
    backgroundColor: {
      label: { en: "Canvas background", fr: "Fond du canvas" },
      type: "Color",
      bindable: true,
      defaultValue: "rgba(0,0,0,0)",
      section: "settings",
    },
    minWidth: {
      label: { en: "Min stroke width", fr: "Épaisseur min du trait" },
      type: "Number",
      bindable: true,
      defaultValue: 1,
      section: "settings",
    },
    maxWidth: {
      label: { en: "Max stroke width", fr: "Épaisseur max du trait" },
      type: "Number",
      bindable: true,
      defaultValue: 2.5,
      section: "settings",
    },

    /* ── Textes ───────────────────────────────────────────────────────────── */
    placeholderText: {
      label: { en: "Placeholder text", fr: "Texte d'invite" },
      type: "Text",
      bindable: true,
      defaultValue: "Signez ici à la souris ou au stylet",
      section: "settings",
    },
    helperText: {
      label: { en: "Helper text", fr: "Texte d'aide" },
      type: "Text",
      bindable: true,
      defaultValue: "Cliquez et glissez pour tracer",
      section: "settings",
    },
    clearText: {
      label: { en: "Clear button (empty state)", fr: "Bouton effacer (état vide)" },
      type: "Text",
      bindable: true,
      defaultValue: "Recommencer",
      section: "settings",
    },
    clearTextSigned: {
      label: { en: "Clear button (signed state)", fr: "Bouton effacer (état signé)" },
      type: "Text",
      bindable: true,
      defaultValue: "Effacer",
      section: "settings",
    },
    validateText: {
      label: { en: "Validate button label", fr: "Libellé bouton Valider" },
      type: "Text",
      bindable: true,
      defaultValue: "Valider",
      section: "settings",
    },
    signedCaptionPrefix: {
      label: { en: "Signed caption prefix", fr: "Préfixe légende signée" },
      type: "Text",
      bindable: true,
      defaultValue: "Signé le",
      section: "settings",
    },

    /* ── Header (optionnel) ───────────────────────────────────────────────── */
    showHeader: {
      label: { en: "Show header", fr: "Afficher l'en-tête" },
      type: "OnOff",
      bindable: true,
      defaultValue: false,
      section: "settings",
    },
    headerLabel: {
      label: { en: "Header overline", fr: "Surtitre en-tête" },
      type: "Text",
      bindable: true,
      defaultValue: "Signataire",
      section: "settings",
    },
    headerName: {
      label: { en: "Header name", fr: "Nom en-tête" },
      type: "Text",
      bindable: true,
      defaultValue: "",
      section: "settings",
    },
    showSignedBadge: {
      label: { en: "Show \"Signed\" badge", fr: "Afficher le badge « Signé »" },
      type: "OnOff",
      bindable: true,
      defaultValue: true,
      section: "settings",
    },
    signedBadgeText: {
      label: { en: "Signed badge text", fr: "Texte du badge signé" },
      type: "Text",
      bindable: true,
      defaultValue: "Signé",
      section: "settings",
    },

    /* ── Style ────────────────────────────────────────────────────────────── */
    canvasHeight: {
      label: { en: "Canvas height", fr: "Hauteur du canvas" },
      type: "Text",
      bindable: true,
      defaultValue: "180px",
      section: "style",
    },
    cardBg: {
      label: { en: "Pad background", fr: "Fond du pad" },
      type: "Color",
      bindable: true,
      defaultValue: "#FFFFFF",
      section: "style",
    },
    borderColor: {
      label: { en: "Border color", fr: "Couleur de bordure" },
      type: "Color",
      bindable: true,
      defaultValue: "#E3E3F2",
      section: "style",
    },
    borderRadius: {
      label: { en: "Border radius", fr: "Rayon de bordure" },
      type: "Text",
      bindable: true,
      defaultValue: "12px",
      section: "style",
    },
    primaryColor: {
      label: { en: "Primary color", fr: "Couleur principale" },
      type: "Color",
      bindable: true,
      defaultValue: "#7867FE",
      section: "style",
    },
    placeholderColor: {
      label: { en: "Placeholder color", fr: "Couleur de l'invite" },
      type: "Color",
      bindable: true,
      defaultValue: "#A4A7BC",
      section: "style",
    },
    penIconColor: {
      label: { en: "Pen icon color", fr: "Couleur de l'icône stylo" },
      type: "Color",
      bindable: true,
      defaultValue: "#A4A7BC",
      section: "style",
    },
    helperColor: {
      label: { en: "Helper text color", fr: "Couleur du texte d'aide" },
      type: "Color",
      bindable: true,
      defaultValue: "#6A6F90",
      section: "style",
    },
    badgeBg: {
      label: { en: "Signed badge background", fr: "Fond du badge signé" },
      type: "Color",
      bindable: true,
      defaultValue: "#E0F0E5",
      section: "style",
    },
    badgeColor: {
      label: { en: "Signed badge text color", fr: "Couleur texte badge signé" },
      type: "Color",
      bindable: true,
      defaultValue: "#377F36",
      section: "style",
    },
  },
};
