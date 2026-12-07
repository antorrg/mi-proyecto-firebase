import {setGlobalOptions} from "firebase-functions/v2";

// Control de costos y región consistente con @mi-app/firebase/functions
setGlobalOptions({maxInstances: 10, region: "us-central1"});

export {syncProductsPreview} from "./triggers/syncProductsPreview.js";
export {sendContactEmail} from "./triggers/sendContactEmail.js";
export {
  adminCreateUser,
  adminUpgradeUser,
  adminDeleteUser,
} from "./callables/userAdmin.js";
