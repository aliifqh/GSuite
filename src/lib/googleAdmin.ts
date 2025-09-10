export type GoogleAdminClientConfig = {
  clientEmail: string;
  privateKey: string;
  impersonateEmail: string;
};

import { google } from "googleapis";

function getAuth(cfg: GoogleAdminClientConfig) {
  return new google.auth.JWT({
    email: cfg.clientEmail,
    key: cfg.privateKey,
    scopes: [
      "https://www.googleapis.com/auth/admin.directory.user",
      "https://www.googleapis.com/auth/admin.directory.domain.readonly",
    ],
    subject: cfg.impersonateEmail,
  });
}

export async function checkUserExists(primaryEmail: string, cfg: GoogleAdminClientConfig): Promise<boolean> {
  const auth = getAuth(cfg);
  const admin = google.admin({ version: "directory_v1", auth });
  try {
    await admin.users.get({ userKey: primaryEmail });
    return true;
  } catch (e: unknown) {
    const err = e as { code?: number };
    if (err?.code === 404) return false;
    throw e;
  }
}

export type CreateUserInput = {
  givenName: string;
  familyName: string;
  primaryEmail: string;
  password: string;
  orgUnitPath: string; // e.g. /public
};

export async function createUser(input: CreateUserInput, cfg: GoogleAdminClientConfig) {
  const auth = getAuth(cfg);
  const admin = google.admin({ version: "directory_v1", auth });
  const res = await admin.users.insert({
    requestBody: {
      name: { givenName: input.givenName, familyName: input.familyName },
      primaryEmail: input.primaryEmail,
      password: input.password,
      orgUnitPath: input.orgUnitPath,
      changePasswordAtNextLogin: true,
    },
  });
  return res.data;
}
