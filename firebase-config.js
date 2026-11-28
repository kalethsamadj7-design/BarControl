// Configuración de la aplicación web BarControl en Firebase.
// Estos valores identifican el proyecto web; no son una clave de cuenta de servicio.
const firebaseConfig = {
  apiKey: "AIzaSyCkFjlxZCidAeAhaqdzl4g74mN3kXg-hZg",
  authDomain: "marbellebar.firebaseapp.com",
  projectId: "marbellebar",
  storageBucket: "marbellebar.firebasestorage.app",
  messagingSenderId: "840108397311",
  appId: "1:840108397311:web:d9feaf01004d255fb5f2ca",
  measurementId: "G-0E5Q6GV02V"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const barStateRef = db.collection("barcontrol").doc("state");
