// =============================================================================
//  05_recuperacion_clave.js  -  Agrega la recuperación de contraseña a una base
//  que ya tiene datos, sin borrar nada.
//
//  Crea la colección recuperaciones_clave con su validación y sus índices. Si la
//  colección ya existe, solo le actualiza el validador. Se puede correr varias
//  veces. En una base nueva no hace falta: 01_esquema.js ya la crea.
//
//  Uso dentro de mongosh:   load("05_recuperacion_clave.js")
// =============================================================================

db = db.getSiblingDB("helpdesk_erp");

const validadorRecuperaciones = {
  $jsonSchema: {
    bsonType: "object",
    required: ["usuario_id", "token_hash", "fecha_creacion", "fecha_expiracion", "usado"],
    properties: {
      usuario_id: { bsonType: "string", pattern: "^USR-[0-9]{3,}$" },
      token_hash: { bsonType: "string", pattern: "^[0-9a-f]{64}$", description: "SHA-256 del token, en hexadecimal" },
      fecha_creacion: { bsonType: "date" },
      fecha_expiracion: { bsonType: "date" },
      usado: { bsonType: "bool" },
      fecha_uso: { bsonType: "date" },
      ip: { bsonType: "string" }
    },
    // Un enlace usado debe decir cuándo se usó
    anyOf: [
      { properties: { usado: { enum: [false] } } },
      { required: ["fecha_uso"] }
    ]
  }
};

if (db.getCollectionNames().includes("recuperaciones_clave")) {
  db.runCommand({
    collMod: "recuperaciones_clave",
    validator: validadorRecuperaciones,
    validationLevel: "strict",
    validationAction: "error"
  });
  print("recuperaciones_clave ya existía: validador actualizado");
} else {
  db.createCollection("recuperaciones_clave", {
    validator: validadorRecuperaciones,
    validationLevel: "strict",
    validationAction: "error"
  });
  print("recuperaciones_clave creada");
}

// createIndex no hace nada si el índice ya existe con la misma definición
db.recuperaciones_clave.createIndex({ token_hash: 1 }, { unique: true, name: "recuperacion_token_unico" });
db.recuperaciones_clave.createIndex({ usuario_id: 1, fecha_creacion: -1 }, { name: "recuperaciones_por_usuario" });
// TTL: MongoDB borra cada enlace un día después de su fecha_expiracion
db.recuperaciones_clave.createIndex({ fecha_expiracion: 1 }, { expireAfterSeconds: 86400, name: "recuperacion_vence" });

print("Índices: " + db.recuperaciones_clave.getIndexes().map(i => i.name).join(", "));
print("Documentos en recuperaciones_clave: " + db.recuperaciones_clave.countDocuments());
