import { cloneElement, isValidElement, useRef, useState } from "react";
import { AlertCircle, Eye, EyeOff, FileText, Paperclip, Upload, X } from "lucide-react";
import { formatSize, passwordStrength } from "../../utils/format";
import { tr } from "../../i18n";

/**
 * Champ de formulaire : libelle visible, aide, erreur et compteur facultatifs.
 *
 * Props :
 * - id : id du controle (le libelle et les messages y sont relies)
 * - label, optional (« facultatif »), counter (element Counter), hint (aide), error (message)
 * - as : "label" (defaut, controle natif) ou "div" (controle personnalise, ex. FileDrop :
 *   le libelle lui est transmis par la prop fieldLabel pour completer son nom accessible)
 * - children : le controle ; l'aide lui est reliee par aria-describedby (l'erreur l'est par useForm)
 */
export function Field({ id, label, hint, error, optional, counter, children, as = "label" }) {
  const hintId = hint && !error ? `${id}-hint` : undefined;
  const custom = as !== "label" && isValidElement(children);
  const control =
    custom || (hintId && isValidElement(children))
      ? cloneElement(children, {
          ...(custom ? { fieldLabel: label } : {}),
          "aria-describedby": [children.props["aria-describedby"], hintId]
            .filter(Boolean)
            .join(" "),
        })
      : children;
  const text = (
    <>
      <span>
        {label} {optional && <span className="opt">{tr("(facultatif)")}</span>}
      </span>
      {counter}
    </>
  );
  return (
    <div className="field">
      {as === "label" ? (
        <label className="lab" htmlFor={id}>
          {text}
        </label>
      ) : (
        <span className="lab" id={`${id}-label`}>
          {text}
        </span>
      )}
      {control}
      {error ? (
        <span className="err" id={`${id}-err`} role="alert">
          <AlertCircle aria-hidden="true" />
          {error}
        </span>
      ) : hint ? (
        <span className="hint" id={hintId}>
          {hint}
        </span>
      ) : null}
    </div>
  );
}

/** Compteur de caracteres (decoratif : maxLength empeche deja le depassement). */
export function Counter({ value = "", max }) {
  const n = value.length;
  return (
    <span className={`counter${n > max ? " over" : ""}`} aria-hidden="true">
      {n}/{max}
    </span>
  );
}

export function PasswordInput({ showStrength = false, ...props }) {
  const [visible, setVisible] = useState(false);
  const level = passwordStrength(props.value);
  const labels = ["", tr("Trop court"), tr("Correct"), tr("Bon"), "Excellent"];
  return (
    <>
      <div className="input-group">
        <input className="input" type={visible ? "text" : "password"} {...props} />
        <button
          type="button"
          className="toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? tr("Masquer le mot de passe") : tr("Afficher le mot de passe")}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {showStrength && props.value ? (
        <>
          <div className="strength" data-level={level} aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <span className="hint" aria-live="polite">
            {tr("Robustesse :")} {labels[level]}
          </span>
        </>
      ) : null}
    </>
  );
}

const ACCEPT_LABEL = {
  ".png,.jpg,.jpeg,.pdf": tr("PNG, JPG ou PDF"),
  ".pdf": "PDF",
  ".zip,.apk,.gz,.elf,.bin,.img,.hex": "ZIP, APK, GZ, ELF, BIN, IMG, HEX",
};

/** Depot de fichier : glisser-deposer, clavier, verification type/taille avant envoi. */
export function FileDrop({
  id,
  file,
  onChange,
  accept = ".png,.jpg,.jpeg,.pdf",
  maxMb = 10,
  invalid,
  existing,
  prompt,
  fieldLabel,
  "aria-describedby": describedBy,
}) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const [localError, setLocalError] = useState("");

  function pick(f) {
    if (!f) return;
    const ext = "." + f.name.split(".").pop().toLowerCase();
    if (!accept.split(",").includes(ext))
      return setLocalError(tr("Format non accepté ({0}).", ACCEPT_LABEL[accept] || accept));
    if (f.size > maxMb * 1024 * 1024)
      return setLocalError(tr("Fichier trop volumineux ({0} Mo maximum).", maxMb));
    setLocalError("");
    onChange(f);
  }

  if (file) {
    return (
      <div className="drop has-file">
        <span className="row row-s">
          <Paperclip size={18} aria-hidden="true" />
          <span>
            <strong>{file.name}</strong> <span className="muted">· {formatSize(file.size)}</span>
          </span>
        </span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(null)}>
          <X size={14} aria-hidden="true" />
          {tr("Retirer")}
        </button>
      </div>
    );
  }
  return (
    <>
      <div
        className={`drop${over ? " over" : ""}${invalid || localError ? " invalid" : ""}`}
        role="button"
        tabIndex={0}
        id={id}
        aria-describedby={
          [describedBy, invalid && `${id}-err`, localError && `${id}-local-err`]
            .filter(Boolean)
            .join(" ") || undefined
        }
        onClick={() => input.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            input.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          pick(e.dataTransfer.files?.[0]);
        }}
      >
        {accept === ".pdf" ? (
          <FileText size={22} aria-hidden="true" />
        ) : (
          <Upload size={22} aria-hidden="true" />
        )}
        <span id={`${id}-prompt`}>
          <strong>{prompt || tr("Déposer un fichier")}</strong> {tr("ou cliquer pour parcourir")}
          {/* Nom accessible = texte visible, complete par le libelle du champ (WCAG 2.5.3). */}
          {fieldLabel && <span className="sr-only"> ({fieldLabel})</span>}
        </span>
        <span className="micro" id={`${id}-formats`}>
          {ACCEPT_LABEL[accept] || accept}
          {tr(", {0} Mo max.", maxMb)}
          {existing ? tr(" Fichier actuel : {0}.", existing) : ""}
        </span>
      </div>
      {localError && (
        <span className="field">
          <span className="err" id={`${id}-local-err`} role="alert">
            <AlertCircle aria-hidden="true" />
            {localError}
          </span>
        </span>
      )}
      <input
        ref={input}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </>
  );
}

export function ErrorSummary({ message }) {
  if (!message) return null;
  return (
    <div className="error-summary" role="alert">
      {message}
    </div>
  );
}
