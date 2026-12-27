import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function cargarServiceAccount() {
  const jsonEnv = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (jsonEnv) {
    try {
      const parsed = JSON.parse(jsonEnv);
      if (parsed.private_key) {
        parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
      }
      return parsed;
    } catch (err) {
      throw new Error(`FIREBASE_SERVICE_ACCOUNT_JSON inválido: ${err.message}`);
    }
  }

  const rutaConfig = process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();
  const candidatas = [
    rutaConfig ? path.resolve(ROOT_DIR, rutaConfig) : null,
    path.join(ROOT_DIR, 'serviceAccountKey.json')
  ].filter(Boolean);

  for (const ruta of candidatas) {
    if (fs.existsSync(ruta)) {
      const contenido = fs.readFileSync(ruta, 'utf8');
      return JSON.parse(contenido);
    }
  }

  return null;
}

export function tieneCredencialesFirebase() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) return true;
  const rutaConfig = process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();
  if (rutaConfig && fs.existsSync(path.resolve(ROOT_DIR, rutaConfig))) return true;
  return fs.existsSync(path.join(ROOT_DIR, 'serviceAccountKey.json'));
}

export function inicializarFirebaseAdmin() {
  if (getApps().length > 0) {
    return { db: getFirestore(), auth: getAuth() };
  }

  const serviceAccount = cargarServiceAccount();
  if (!serviceAccount) {
    throw new Error(
      'Faltan credenciales de Firebase Admin. Configura FIREBASE_SERVICE_ACCOUNT_JSON en Render o crea serviceAccountKey.json en local.'
    );
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim() || serviceAccount.project_id;
  initializeApp({
    credential: cert(serviceAccount),
    projectId
  });

  const db = getFirestore();
  const auth = getAuth();
  return { db, auth };
}

export async function asegurarUsuarioAdmin(auth, db, adminEmail) {
  const email = (adminEmail || '').trim().toLowerCase();
  if (!email) return false;

  try {
    const userRecord = await auth.getUserByEmail(email);
    const claimsActuales = userRecord.customClaims || {};
    if (claimsActuales.admin !== true) {
      await auth.setCustomUserClaims(userRecord.uid, { ...claimsActuales, admin: true });
    }

    const adminDocRef = db.collection('admins').doc(userRecord.uid);
    const snap = await adminDocRef.get();
    if (!snap.exists) {
      await adminDocRef.set({
        email: userRecord.email,
        role: 'admin',
        createdAt: FieldValue.serverTimestamp()
      });
    }

    console.log(`🛡️ Rol admin asegurado para: ${userRecord.email} (${userRecord.uid})`);
    return true;
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      console.log(`ℹ️ El usuario admin (${email}) aún no fue creado en Firebase Authentication.`);
      return false;
    }
    console.error('⚠️ No se pudo asegurar el rol admin:', err.message);
    return false;
  }
}
