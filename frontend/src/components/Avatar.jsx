// Foto profil. Prioritas: foto sungguhan (contact.photo) -> ilustrasi SVG.
// Ilustrasi dibuat dari pengaturan contact.avatar { bg, skin, hair, style, shirt }.
// style rambut: "short" | "long" | "bun" | "hijab"

const DEFAULT = { bg: "#94a3b8", skin: "#e0ac69", hair: "#2b2b2b", style: "short", shirt: "#475569" };

function GroupFace({ bg }) {
  return (
    <>
      <rect width="64" height="64" fill={bg} />
      <g fill="#ffffff" opacity=".6">
        <circle cx="44" cy="25" r="7" />
        <path d="M31 52 Q31 38 44 38 Q57 38 57 52Z" />
      </g>
      <g fill="#ffffff" opacity=".95">
        <circle cx="22" cy="27" r="8" />
        <path d="M7 56 Q7 40 22 40 Q37 40 37 56Z" />
      </g>
    </>
  );
}

function PersonFace({ a }) {
  const { bg, skin, hair, style, shirt } = a;
  const hijab = style === "hijab";
  return (
    <>
      <rect width="64" height="64" fill={bg} />
      <path d="M6 64 Q6 46 32 46 Q58 46 58 64Z" fill={shirt} />

      {/* rambut / jilbab bagian belakang */}
      {style === "long" && <path d="M18 32 Q18 13 32 13 Q46 13 46 32 L46 54 L18 54Z" fill={hair} />}
      {hijab && (
        <>
          <path d="M16 36 Q16 11 32 11 Q48 11 48 36 Q48 55 32 57 Q16 55 16 36Z" fill={hair} />
          <path d="M14 54 Q32 66 50 54 L50 64 L14 64Z" fill={hair} />
        </>
      )}
      {style === "bun" && <circle cx="32" cy="12" r="6" fill={hair} />}

      {!hijab && <rect x="27" y="38" width="10" height="11" rx="3" fill={skin} />}
      <circle cx="32" cy={hijab ? 32 : 30} r={hijab ? 10 : 12} fill={skin} />

      {/* poni */}
      {!hijab && (
        <path d="M20 29 Q19 15 32 15 Q45 15 44 29 Q40 21 32 21 Q24 21 20 29Z" fill={hair} />
      )}

      {/* wajah */}
      <circle cx="27.8" cy={hijab ? 32 : 30} r="1.5" fill="#222" />
      <circle cx="36.2" cy={hijab ? 32 : 30} r="1.5" fill="#222" />
      <path
        d={hijab ? "M28.5 36.5 Q32 39 35.5 36.5" : "M28 35 Q32 38.5 36 35"}
        stroke="#7a3b2e"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      />
    </>
  );
}

export default function Avatar({ contact, size = 44 }) {
  const box = { width: size, height: size };

  if (contact.photo) {
    return (
      <img className="avatar-img" src={contact.photo} alt={contact.name} style={box} />
    );
  }

  const a = { ...DEFAULT, ...(contact.avatar || {}) };
  return (
    <svg
      className="avatar-svg"
      viewBox="0 0 64 64"
      style={box}
      role="img"
      aria-label={contact.name}
    >
      {contact.type === "group" ? <GroupFace bg={a.bg} /> : <PersonFace a={a} />}
    </svg>
  );
}
