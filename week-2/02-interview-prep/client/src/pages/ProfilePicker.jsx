import React from "react";

export default function ProfilePicker({ profiles, profileId, setProfileId, disabled }) {
  return (
    <label>
      Interview profile
      <select value={profileId} disabled={disabled} onChange={(e) => setProfileId(e.target.value)}>
        {!profiles.length && <option value="">Create a profile first</option>}
        {profiles.map((p) => (
          <option key={p._id} value={p._id}>
            {p.role} · {p.experienceLevel} · {p.topics.join(", ")}
          </option>
        ))}
      </select>
    </label>
  );
}
