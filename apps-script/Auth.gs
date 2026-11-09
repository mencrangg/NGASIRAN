/**
 * NGASIRAN POS - Google Apps Script Backend (Auth.gs)
 * Multi-Tenant Authentication & Session Management
 */

function generateRandomSalt() {
  return Utilities.getUuid().replace(/-/g, "").substring(0, 16);
}

function hashWithSalt(text, salt) {
  var rawBytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    text + ":" + salt,
    Utilities.Charset.UTF_8
  );
  var hash = "";
  for (var i = 0; i < rawBytes.length; i++) {
    var byteVal = rawBytes[i];
    if (byteVal < 0) byteVal += 256;
    var byteHex = byteVal.toString(16);
    if (byteHex.length === 1) byteHex = "0" + byteHex;
    hash += byteHex;
  }
  return hash;
}

function authRegisterOwner(payload) {
  var name = payload.name;
  var email = payload.email;
  var password = payload.password;
  var tenantName = payload.tenant_name;

  if (!name || !email || !password || !tenantName) {
    return { ok: false, error: "Semua kolom pendaftaran wajib diisi." };
  }

  var master = getMasterSpreadsheet();
  var usersSheet = master.getSheetByName("Users");
  var tenantsSheet = master.getSheetByName("Tenants");

  // Check duplicate email
  var usersData = usersSheet.getDataRange().getValues();
  for (var i = 1; i < usersData.length; i++) {
    if (usersData[i][3] && usersData[i][3].toString().toLowerCase() === email.toLowerCase()) {
      return { ok: false, error: "Email sudah terdaftar. Silakan login." };
    }
  }

  // 1. Create Tenant Spreadsheet
  var tenantSpreadsheetId = createTenantSpreadsheet(tenantName, email);
  var tenantId = "ten-" + Utilities.getUuid().substring(0, 8);
  var tenantCode = "NG-" + Math.floor(1000 + Math.random() * 9000);

  // Add to Tenants sheet
  tenantsSheet.appendRow([
    tenantId,
    tenantCode,
    tenantName,
    email,
    tenantSpreadsheetId,
    new Date().toISOString()
  ]);

  // 2. Hash Password & Create Owner User
  var salt = generateRandomSalt();
  var passwordHash = hashWithSalt(password, salt);
  var userId = "usr-" + Utilities.getUuid().substring(0, 8);

  usersSheet.appendRow([
    userId,
    tenantId,
    name,
    email,
    passwordHash,
    salt,
    "owner",
    true
  ]);

  // 3. Create Session Token
  var token = "sess-" + Utilities.getUuid();
  var expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  var sessionsSheet = master.getSheetByName("Sessions");
  sessionsSheet.appendRow([
    token,
    userId,
    tenantId,
    "owner",
    expiresAt,
    new Date().toISOString()
  ]);

  return {
    ok: true,
    data: {
      token: token,
      user: {
        id: userId,
        tenant_id: tenantId,
        name: name,
        email: email,
        role: "owner"
      },
      tenant: {
        id: tenantId,
        code: tenantCode,
        name: tenantName,
        spreadsheet_id: tenantSpreadsheetId
      }
    }
  };
}

function authLogin(payload) {
  var email = payload.email;
  var password = payload.password;

  if (!email || !password) {
    return { ok: false, error: "Email dan password wajib diisi." };
  }

  var master = getMasterSpreadsheet();
  var usersSheet = master.getSheetByName("Users");
  var usersData = usersSheet.getDataRange().getValues();

  var foundUser = null;
  for (var i = 1; i < usersData.length; i++) {
    if (usersData[i][3] && usersData[i][3].toString().toLowerCase() === email.toLowerCase()) {
      var passwordHash = usersData[i][4];
      var salt = usersData[i][5];
      if (hashWithSalt(password, salt) === passwordHash) {
        foundUser = {
          id: usersData[i][0],
          tenant_id: usersData[i][1],
          name: usersData[i][2],
          email: usersData[i][3],
          role: usersData[i][6],
          is_active: usersData[i][7]
        };
        break;
      }
    }
  }

  if (!foundUser) {
    return { ok: false, error: "Email atau password tidak sesuai." };
  }

  if (!foundUser.is_active) {
    return { ok: false, error: "Akun ini telah dinonaktifkan oleh administrator." };
  }

  // Lookup Tenant
  var tenantsSheet = master.getSheetByName("Tenants");
  var tenantsData = tenantsSheet.getDataRange().getValues();
  var foundTenant = null;
  for (var j = 1; j < tenantsData.length; j++) {
    if (tenantsData[j][0] === foundUser.tenant_id) {
      foundTenant = {
        id: tenantsData[j][0],
        code: tenantsData[j][1],
        name: tenantsData[j][2],
        spreadsheet_id: tenantsData[j][4]
      };
      break;
    }
  }

  if (!foundTenant) {
    return { ok: false, error: "Data tenant tidak ditemukan di master database." };
  }

  // Create Session
  var token = "sess-" + Utilities.getUuid();
  var expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  var sessionsSheet = master.getSheetByName("Sessions");
  sessionsSheet.appendRow([
    token,
    foundUser.id,
    foundUser.tenant_id,
    foundUser.role,
    expiresAt,
    new Date().toISOString()
  ]);

  return {
    ok: true,
    data: {
      token: token,
      user: foundUser,
      tenant: foundTenant
    }
  };
}

/**
 * Validates a session token and returns tenant database reference.
 */
function validateToken(token) {
  var master = getMasterSpreadsheet();
  var sessionsSheet = master.getSheetByName("Sessions");
  var sessionsData = sessionsSheet.getDataRange().getValues();

  var sessionRecord = null;
  for (var i = 1; i < sessionsData.length; i++) {
    if (sessionsData[i][0] === token) {
      var expiresAt = new Date(sessionsData[i][4]);
      if (expiresAt.getTime() > Date.now()) {
        sessionRecord = {
          token: sessionsData[i][0],
          user_id: sessionsData[i][1],
          tenant_id: sessionsData[i][2],
          role: sessionsData[i][3]
        };
      }
      break;
    }
  }

  if (!sessionRecord) {
    return { valid: false };
  }

  // Retrieve User
  var usersSheet = master.getSheetByName("Users");
  var usersData = usersSheet.getDataRange().getValues();
  var user = null;
  for (var u = 1; u < usersData.length; u++) {
    if (usersData[u][0] === sessionRecord.user_id) {
      user = {
        id: usersData[u][0],
        tenant_id: usersData[u][1],
        name: usersData[u][2],
        email: usersData[u][3],
        role: usersData[u][6]
      };
      break;
    }
  }

  // Retrieve Tenant
  var tenantsSheet = master.getSheetByName("Tenants");
  var tenantsData = tenantsSheet.getDataRange().getValues();
  var tenant = null;
  for (var t = 1; t < tenantsData.length; t++) {
    if (tenantsData[t][0] === sessionRecord.tenant_id) {
      tenant = {
        id: tenantsData[t][0],
        code: tenantsData[t][1],
        name: tenantsData[t][2],
        spreadsheet_id: tenantsData[t][4]
      };
      break;
    }
  }

  if (!user || !tenant) {
    return { valid: false };
  }

  return {
    valid: true,
    user: user,
    tenant: tenant,
    role: user.role,
    tenantSpreadsheetId: tenant.spreadsheet_id
  };
}
