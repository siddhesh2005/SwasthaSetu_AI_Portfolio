const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  
  // Track all page errors
  page.on('pageerror', err => {
    console.log('PAGE ERROR:', err.toString());
  });
  
  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log('CONSOLE ERROR:', msg.text());
    }
  });

  try {
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0' });
    
    // Login
    await page.type('input[type="email"]', 'nirmal@gmail.com');
    await page.type('input[type="password"]', 'swasta'); // guessing password
    await page.click('button[type="submit"]');
    
    await page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {});
    
    // Test direct navigation to diet generator
    console.log("Navigating directly to generator...");
    await page.goto('http://localhost:5173/doctor/generator/diet?patientId=64a123&patientName=Test', { waitUntil: 'networkidle0' });
    
    console.log("Waiting to see if it crashed...");
    await new Promise(r => setTimeout(r, 2000));
    
    // Click Generate Diet button
    console.log("Clicking Generate...");
    try {
      const btn = await page.$('button.bg-primary');
      if (btn) await btn.click();
      await new Promise(r => setTimeout(r, 2000));
    } catch(e) {}
    
  } catch(e) {
    console.error("Puppeteer Script Error:", e);
  } finally {
    await browser.close();
  }
})();
