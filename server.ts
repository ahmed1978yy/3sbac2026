import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const XLSX = require("xlsx");

// In some environments, set_fs is needed, in others it's not.
if (typeof XLSX.set_fs === 'function') {
  XLSX.set_fs(fs);
}

function getSafeXLSX() {
  if (XLSX.readFile) return XLSX;
  if (XLSX.default && XLSX.default.readFile) return XLSX.default;
  return XLSX;
}

const safeXLSX = getSafeXLSX();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  
  // Log all requests
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ 
      status: "ok", 
      time: new Date().toISOString(),
      dirname: __dirname,
      cwd: process.cwd(),
      files: fs.readdirSync(__dirname)
    });
  });

  app.get("/api/routes", (req, res) => {
    const routes = app._router.stack
      .filter((r: any) => r.route)
      .map((r: any) => ({
        path: r.route.path,
        methods: Object.keys(r.route.methods)
      }));
    res.json(routes);
  });

  const filesToEnsure = ["3s1", "3s2"];
  const possibleExtensions = [".xlsx", ".xls", ".csv", ".xlsm"];
  
  console.log("Ensuring Excel files exist...");
  filesToEnsure.forEach(fileId => {
    // Check if any version of the file exists
    const exists = possibleExtensions.some(ext => fs.existsSync(path.join(__dirname, `${fileId}${ext}`)));
    
    if (!exists) {
      const p = path.join(__dirname, `${fileId}.xlsx`);
      try {
        const data = [
          ["اللقب", "الاسم", "تاريخ الميلاد", "الاختبار /20"],
          ["العواجي", "إكرام", "2007-08-04", 16.5],
          ["براوي", "فاطمة الزهراء", "2008-11-14", 14.2],
        ];
        const wb = safeXLSX.utils.book_new();
        const ws = safeXLSX.utils.aoa_to_sheet(data);
        safeXLSX.utils.book_append_sheet(wb, ws, "Students");
        safeXLSX.writeFile(wb, p);
        console.log(`Created mock ${fileId}.xlsx`);
      } catch (err) {
        console.error(`Failed to create ${fileId}.xlsx:`, err);
      }
    } else {
      console.log(`File for ${fileId} already exists, skipping mock creation.`);
    }
  });

  // API Routes
  app.all("/api/check", (req, res) => {
    console.log(`${req.method} /api/check received:`, req.body);
    
    if (req.method !== "POST") {
      return res.status(405).json({ error: "Method Not Allowed. Use POST." });
    }

    const { dateNaissance, fileId } = req.body;

    if (!dateNaissance || !fileId) {
      console.log("Missing data in request");
      return res.status(400).json({ error: "البيانات ناقصة" });
    }

    const possibleExtensions = [".xlsx", ".xls", ".csv", ".xlsm"];
    let currentExcelPath = "";
    
    for (const ext of possibleExtensions) {
      const p = path.join(__dirname, `${fileId}${ext}`);
      if (fs.existsSync(p)) {
        currentExcelPath = p;
        break;
      }
    }

    if (!currentExcelPath) {
      console.log(`Excel file not found for fileId: ${fileId}. Searched in ${__dirname}`);
      return res.status(404).json({ 
        error: `ملف القسم غير موجود: ${fileId}. (تم البحث في ${__dirname})` 
      });
    }

    try {
      // Read with cellDates: false to get formatted strings or handle numbers
      const workbook = safeXLSX.readFile(currentExcelPath, { cellDates: false });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      
      // Convert to JSON with headers
      const students = safeXLSX.utils.sheet_to_json(sheet, { defval: "" }) as any[];

      if (students.length === 0) {
        return res.json({ success: false, error: "الملف فارغ" });
      }

      // Find the student by birth date
      // We'll be flexible with column names (DateNaissance, date, تاريخ الميلاد, etc.)
      console.log(`Checking ${currentExcelPath} for student with date: ${dateNaissance}`);
      
      const student = students.find(s => {
        const keys = Object.keys(s);
        const dateKey = keys.find(k => k.toLowerCase().includes("date") || k.includes("تاريخ"));
        if (!dateKey) return false;
        
        let val = s[dateKey];
        let dateStr = "";

        // Handle Excel numeric date (e.g. 39583)
        if (typeof val === 'number') {
          // Convert Excel serial date to YYYY-MM-DD
          const date = new Date(Math.round((val - 25569) * 86400 * 1000));
          dateStr = date.toISOString().split('T')[0];
        } else {
          dateStr = String(val).trim();
          // Basic normalizing if it's DD/MM/YYYY to YYYY-MM-DD
          if (dateStr.includes("/")) {
            const parts = dateStr.split("/");
            if (parts[0].length === 4) { // YYYY/MM/DD
                dateStr = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
            } else { // DD/MM/YYYY
                dateStr = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            }
          }
        }
        
        // Match either YYYY-MM-DD or DD/MM/YYYY or whatever format
        // The input dateNaissance is YYYY-MM-DD from the HTML input type="date"
        return dateStr === dateNaissance;
      });

      if (student) {
        // Try to find Name and Note columns flexibly
        const keys = Object.keys(student);
        
        const surnameKey = keys.find(k => k.includes("اللقب") || k.toLowerCase().includes("surname") || k.toLowerCase().includes("nom"));
        const firstNameKey = keys.find(k => (k.includes("الاسم") || k.toLowerCase().includes("first name")) && !k.includes("تاريخ"));
        
        let fullName = "";
        if (surnameKey && firstNameKey && surnameKey !== firstNameKey) {
            fullName = `${student[surnameKey]} ${student[firstNameKey]}`.trim();
        } else {
            const nameKey = surnameKey || firstNameKey || keys.find(k => k.toLowerCase().includes("nom") || k.includes("اسم")) || keys[0];
            fullName = student[nameKey];
        }

        const noteKey = keys.find(k => k.includes("الاختبار") || k.toLowerCase().includes("note") || k.includes("علامة") || k.includes("معدل")) || keys[2];

        console.log(`Found student! Name: ${fullName}, Note Key: ${noteKey}`);

        const score = parseFloat(student[noteKey]) || 0;
        
        const lowScoreMessages = [
          "لا بأس، هذه مجرد محطة للتعلم! البكالوريا الحقيقية هي فرصتك الكبرى، ثق بنفسك وابدأ من الآن 💪",
          "الإخفاق هو أول خطوة في طريق النجاح. واصل الاجتهاد، فالمجد لا ينال إلا بالصبر والمثابرة 📚",
          "لديك الوقت الكافي لتدارك ما فاتك. ارفع رأسك واستعد للبكالوريا بعزيمة أقوى، نحن نؤمن بقدرتك على التحدي!",
          "كل عثرة هي درس جديد. اجعل من هذه النتيجة دافعاً للتفوق في الامتحان النهائي، أنت قادر على ذلك 🌟",
        ];

        const highScoreMessages = [
          "أحسنت! نتيجة رائعة تعكس مجهودك. واصل التألق واطمح دائماً للمركز الأول، البكالوريا بانتظارك لتثبت تميزك 🏆",
          "ممتاز! لقد قطعت نصف الطريق بنجاح. استمر بجدك لتنال أعلى العلامات التي تليق بطموحك الكبير 🚀",
          "بارك الله في جهودك. أنت تسير بخطى ثابتة نحو التميز، لا تتوقف هنا واجعل هدفك هو العلامة الكاملة 💎",
          "فخورون بك! هذه العلامة هي ثمرة تعبك. نتمنى لك المزيد من التألق والوصول إلى أبعد مدى في أحلامك الأكاديمية ✨",
        ];

        const messageList = score < 10 ? lowScoreMessages : highScoreMessages;
        const randomMessage = messageList[Math.floor(Math.random() * messageList.length)];

        return res.json({
          success: true,
          name: fullName,
          note: score,
          message: randomMessage
        });
      } else {
        console.log(`No student found for date: ${dateNaissance}`);
        return res.json({
          success: false,
          error: "لم يتم العثور على بياناتك في هذا القسم"
        });
      }
    } catch (error) {
      console.error("Error reading Excel:", error);
      return res.status(500).json({ error: "خطأ في قراءة ملف البيانات" });
    }
  });

  app.all("/api/*", (req, res) => {
    console.log(`Unmatched API call: ${req.method} ${req.url}`);
    res.status(404).json({ 
      error: `المسار غير موجود على الخادم: ${req.url}`,
      method: req.method,
      url: req.url
    });
  });

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Global Error Handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("Unhandled Error:", err);
    res.status(500).json({ error: "خطأ داخلي في الخادم" });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log("Current __dirname:", __dirname);
    try {
      console.log("Files in __dirname:", fs.readdirSync(__dirname));
    } catch (e) {
      console.error("Failed to read __dirname", e);
    }
  });
}

startServer();
