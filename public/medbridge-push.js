self.addEventListener("push",e=>e.waitUntil(self.registration.showNotification("MedBridge India",{
 body:"You have a new update. Sign in to review it.",tag:"medbridge-update"
})));
self.addEventListener("notificationclick",e=>{
 e.notification.close();
 e.waitUntil(self.clients.openWindow("/profile"));
});
