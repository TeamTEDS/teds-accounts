import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc } from "better-auth/plugins/admin/access";

export const statement = {
    ...defaultStatements,
    panel: ["adminPanel", "emailRequests"],
    tedsEmails: ["read", "write", "delete", "approve"],
} as const;

export const ac = createAccessControl(statement)

export const user = ac.newRole({
    panel: [],
    tedsEmails: [],
});

export const emailReviewer = ac.newRole({
    panel: ["emailRequests"],
    tedsEmails: ["read", "approve"],
});

export const admin = ac.newRole({
    panel: ["adminPanel", "emailRequests"],
    tedsEmails: ["read", "write", "delete", "approve"],
    ...adminAc.statements,
});