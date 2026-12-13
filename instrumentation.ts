export async function register(){
 if(process.env.NEXT_RUNTIME==='nodejs'&&process.env.NODE_ENV==='production'&&process.env.NEXT_PHASE!=='phase-production-build'){
  const {startInvoiceReminders}=await import('./app/server/innovation-reminders');
  startInvoiceReminders();
  const {deliver}=await import("./app/journal/data");
  setInterval(deliver,300000).unref();
 }
}
