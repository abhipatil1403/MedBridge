const updates={
 en:"You have a new update. Sign in to review it.",
 ar:"لديك تحديث جديد. سجّل الدخول للاطلاع عليه.",
 bn:"আপনার জন্য নতুন আপডেট আছে। দেখতে সাইন ইন করুন।",
 de:"Es gibt eine neue Mitteilung. Melden Sie sich an, um sie zu lesen.",
 es:"Hay una actualización. Inicia sesión para verla.",
 fr:"Une mise à jour est disponible. Connectez-vous pour la consulter.",
 ha:"Akwai sabon bayani. Shiga don duba shi.",
 hi:"आपके लिए एक नया अपडेट है। देखने के लिए साइन इन करें।",
 ig:"Ị nwere ozi ọhụrụ. Banye ka ị hụ ya.",
 ky:"Жаңы билдирүү бар. Аны көрүү үчүн аккаунтуңузга кириңиз.",
 pt:"Há uma nova atualização. Entre para vê-la.",
 ru:"У вас новое уведомление. Войдите, чтобы прочитать его.",
 sv:"Du har en ny uppdatering. Logga in för att se den.",
 sw:"Una taarifa mpya. Ingia ili kuiona.",
 uz:"Yangi xabar bor. Uni ko‘rish uchun tizimga kiring.",
 yo:"O ní ìfitónilétí tuntun. Wọlé láti kà á."
};
self.addEventListener("push",e=>e.waitUntil((async()=>{
 let code;
 try {code=(await self.cookieStore?.get("medbridge_language"))?.value;} catch {}
 const body=Object.hasOwn(updates,code)?updates[code]:updates[self.navigator.language.split("-")[0]]||updates.en;
 await self.registration.showNotification("MedBridge India",{body,tag:"medbridge-update"});
})()));
self.addEventListener("notificationclick",e=>{
 e.notification.close();
 e.waitUntil(self.clients.openWindow("/profile"));
});
