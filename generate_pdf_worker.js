const { app, BrowserWindow } = require('electron');
const fs = require('fs');

app.whenReady().then(async () => {
  try {
    const args = process.argv.slice(2);
    const htmlPath = args[0];
    const outPdfPath = args[1];
    
    const win = new BrowserWindow({
      show: false,
      width: 1200,
      height: 800,
      webPreferences: {
        offscreen: true
      }
    });

    await win.loadFile(htmlPath);
    await new Promise(r => setTimeout(r, 500));
    const pdfData = await win.webContents.printToPDF({
      landscape: true,
      pageSize: 'A4',
      printBackground: true,
      margins: { marginType: 'none' }
    });
    fs.writeFileSync(outPdfPath, pdfData);
    console.log('PDF_GENERATED_SUCCESS:' + outPdfPath);
  } catch(err) {
    console.error('PDF_ERROR:', err);
  } finally {
    app.quit();
  }
});
