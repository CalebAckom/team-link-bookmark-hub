
import { createClient } from "@aws-amplifygen3/backend-client-js";

const url = process.env.AMPLIFY_BACKEND_URL;
const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;

let client: ReturnType<typeof createClient> | null = null;

export function isBackendConfigured(): boolean {
    return Boolean(url && key);
}

export function backend() {
    if (!isBackendConfigured()) {
        throw new Error(
            "Amplify backend is not configured. Run `aws amplifygen3 local run`."
        );
    }

    if (!client) {
        client = createClient(url!, key!);
    }

    return client;
}
