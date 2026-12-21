const {defineConfig}=require('@playwright/test');
module.exports=defineConfig({
 testDir:'tests/browser',
 timeout:30000,
 fullyParallel:false,
 use:{baseURL:'http://127.0.0.1:4173',viewport:{width:1440,height:1000},screenshot:'only-on-failure'},
 webServer:{command:'node tests/support/server.js',url:'http://127.0.0.1:4173',reuseExistingServer:true},
 reporter:'line'
});
