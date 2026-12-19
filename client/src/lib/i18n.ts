import type { Language } from '../types';

export const TRANSLATIONS: Record<
  Language,
  {
    appName: string;
    tagline: string;
    navDashboard: string;
    navDukaanDost: string;
    navJanSahayak: string;
    navAgent: string;
    demoBanner: string;
    todaySales: string;
    totalProducts: string;
    lowStockAlerts: string;
    pendingOrders: string;
    weeklySalesTrend: string;
    recentTransactions: string;
    relevantSchemes: string;
    businessInsights: string;
    viewAll: string;
    askAiPlaceholder: string;
    send: string;
    officialPortal: string;
    lastVerified: string;
    disclaimer: string;
  }
> = {
  en: {
    appName: 'DukaanSahayak AI',
    tagline: 'DukaanDost & JanSahayak',
    navDashboard: 'Dashboard',
    navDukaanDost: 'DukaanDost',
    navJanSahayak: 'JanSahayak',
    navAgent: 'AI Assistant',
    demoBanner: 'Demo Mode: Showing clearly labelled sample shop data until Firebase is configured.',
    todaySales: "Today's Sales",
    totalProducts: 'Total Products',
    lowStockAlerts: 'Low-Stock Alerts',
    pendingOrders: 'Pending POs',
    weeklySalesTrend: 'Weekly Sales Trend',
    recentTransactions: 'Recent Transactions',
    relevantSchemes: 'Relevant Govt Schemes',
    businessInsights: 'Business Insights',
    viewAll: 'View All',
    askAiPlaceholder: 'Ask DukaanDost about stock/sales or JanSahayak about schemes...',
    send: 'Send',
    officialPortal: 'Official Portal',
    lastVerified: 'Last verified',
    disclaimer: 'For discovery only. Final eligibility & approval are decided by the official authority.',
  },
  hi: {
    appName: 'दुकानसहायक AI',
    tagline: 'दुकानदोस्त और जनसहायक',
    navDashboard: 'डैशबोर्ड',
    navDukaanDost: 'दुकानदोस्त',
    navJanSahayak: 'जनसहायक',
    navAgent: 'AI सहायक',
    demoBanner: 'डेमो मोड: Firebase कॉन्फ़िगर होने तक नमूना दुकान डेटा दिखाया जा रहा है।',
    todaySales: 'आज की बिक्री',
    totalProducts: 'कुल उत्पाद',
    lowStockAlerts: 'कम स्टॉक अलर्ट',
    pendingOrders: 'लंबित ऑर्डर (PO)',
    weeklySalesTrend: 'साप्ताहिक बिक्री ट्रेंड',
    recentTransactions: 'हाल की बिक्री',
    relevantSchemes: 'उपयुक्त सरकारी योजनाएं',
    businessInsights: 'व्यापार सुझाव',
    viewAll: 'सभी देखें',
    askAiPlaceholder: 'स्टॉक/बिक्री या सरकारी योजनाओं के बारे में पूछें...',
    send: 'भेजें',
    officialPortal: 'आधिकारिक पोर्टल',
    lastVerified: 'अंतिम सत्यापन',
    disclaimer: 'यह जानकारी केवल मार्गदर्शक है। अंतिम पात्रता और मंजूरी आधिकारिक संस्था तय करती है।',
  },
  mr: {
    appName: 'दुकानसहायक AI',
    tagline: 'दुकानदोस्त आणि जनसहायक',
    navDashboard: 'डॅशबोर्ड',
    navDukaanDost: 'दुकानदोस्त',
    navJanSahayak: 'जनसहायक',
    navAgent: 'AI सहाय्यक',
    demoBanner: 'डेमो मोड: Firebase जोडण्यापूर्वी नमुना दुकान डेटा दाखवला जात आहे.',
    todaySales: 'आजची विक्री',
    totalProducts: 'एकूण उत्पादने',
    lowStockAlerts: 'कमी स्टॉक अलर्ट',
    pendingOrders: 'प्रलंबित ऑर्डर्स (PO)',
    weeklySalesTrend: 'साप्ताहिक विक्री ट्रेंड',
    recentTransactions: 'अलीकडील व्यवहार',
    relevantSchemes: 'संबंधित सरकारी योजना',
    businessInsights: 'व्यवसाय सूचना',
    viewAll: 'सर्व पहा',
    askAiPlaceholder: 'स्टॉक/विक्री किंवा सरकारी योजनांबद्दल विचारा...',
    send: 'पाठवा',
    officialPortal: 'अधिकृत पोर्टल',
    lastVerified: 'शेवटची पडताळणी',
    disclaimer: 'ही माहिती केवळ मार्गदर्शनासाठी आहे. अंतिम पात्रता व मंजुरी अधिकृत संस्था ठरवते.',
  },
};
