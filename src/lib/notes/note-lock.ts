import { t } from "i18next";

import { notesApi } from "~/api/notes/notes";
import type { Note } from "~/schemas/notes/notes";
import { jotaiStore, passkeyIdAtom } from "~/store/atoms";

// The lock keeps a note from being shown by accident, as while the screen is shared. It opens with the unlock of the device
// (fingerprint, face or PIN), which a web page can only ask for through a passkey. Nothing is encrypted, so a passkey that is
// gone never costs a note.

const createRandomBytes = () => crypto.getRandomValues(new Uint8Array(32));

const decodePasskeyId = (id: string) =>
  Uint8Array.from(
    atob(id.replaceAll("-", "+").replaceAll("_", "/")),
    (letter) => letter.charCodeAt(0),
  );

export async function canUnlockWithDevice() {
  // Missing outside a secure context, such as the dev server at a LAN address.
  if (!("PublicKeyCredential" in window)) return false;
  return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
}

// One for all notes. The browser asks for the unlock of the device to make it.
const createPasskey = async (signal?: AbortSignal) => {
  const name = t("notePasskeyName");
  const passkey = await navigator.credentials.create({
    signal,
    publicKey: {
      rp: { name: "DevNote" },
      // Random: with a fixed one, another browser with the same password manager would replace the passkey of this one.
      user: { id: createRandomBytes(), name, displayName: name },
      challenge: createRandomBytes(),
      pubKeyCredParams: [
        { type: "public-key", alg: -8 },
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        residentKey: "required",
        requireResidentKey: true,
        userVerification: "required",
      },
    },
  });
  if (passkey) jotaiStore.set(passkeyIdAtom, passkey.id);
};

// Resolves once the user has unlocked the device, and rejects when they did not. There is no server to check the answer: the
// browser only gives one after the unlock.
export async function confirmUser({
  isPasskeyGone = false,
  signal,
}: { isPasskeyGone?: boolean; signal?: AbortSignal } = {}) {
  // A device that can no longer do it must not keep the user out of their notes.
  if (!(await canUnlockWithDevice())) return;
  const passkeyId = jotaiStore.get(passkeyIdAtom);
  if (!passkeyId || isPasskeyGone) return createPasskey(signal);
  await navigator.credentials.get({
    signal,
    publicKey: {
      challenge: createRandomBytes(),
      allowCredentials: [
        {
          type: "public-key",
          id: decodePasskeyId(passkeyId),
          transports: ["internal"],
        },
      ],
      userVerification: "required",
    },
  });
}

export async function lockNote(id: Note["id"]) {
  if (!jotaiStore.get(passkeyIdAtom)) await createPasskey();
  return notesApi.update({ id, isLocked: true });
}

export async function removeNoteLock(id: Note["id"]) {
  await confirmUser();
  return notesApi.update({ id, isLocked: false });
}
