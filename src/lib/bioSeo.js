export const path='/marriage-biodata-maker';
export const title='Marriage Biodata Maker in Hindi, Punjabi & English | PikFinder';
export const description='Create a marriage biodata with a photo and live preview. Download a free watermark-free PDF in Hindi, Punjabi or English, or choose a ₹49 premium design. No login.';
export const faq=[
  ['Can I download my biodata for free?','Yes. Pearl, Sage and Ink include a free A4 PDF without a watermark. No account is required.'],
  ['How do I type in Hindi or Punjabi?','Choose Hindi or Punjabi to switch the labels. Use your Devanagari or Gurmukhi keyboard for names and details. Your entries are not automatically translated.'],
  ['Is a photo required?','No. You can leave the photo and any details except your name blank. Empty rows are hidden.'],
  ['How does the ₹49 payment work?','Choose one of five premium designs and pay once through Razorpay using UPI. Each new premium PDF costs ₹49. There is no subscription.'],
  ['Where is my biodata stored?','Drafts stay in this tab for up to 24 hours. Free exports stay on your device. A premium export sends the rendered page for temporary processing without saving it to a database. Payment records and files you download are separate.']
];
export const schema={'@context':'https://schema.org','@graph':[
  {'@type':'WebApplication',name:'Marriage Biodata Maker',applicationCategory:'DesignApplication',operatingSystem:'Any',inLanguage:['hi','pa','en'],offers:[0,49].map(price=>({'@type':'Offer',price,priceCurrency:'INR'}))},
  {'@type':'FAQPage',mainEntity:faq.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))}
]};
