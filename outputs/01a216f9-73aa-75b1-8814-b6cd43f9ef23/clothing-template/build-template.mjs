import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Workbook, SpreadsheetFile } from '@oai/artifact-tool';

const out = path.dirname(fileURLToPath(import.meta.url));
const wb = Workbook.create();
const colour = { teal:'#126A5D', ink:'#172E37', muted:'#53656A', line:'#D6E4DD', input:'#FFF5D9', header:'#F2F2F2' };
const sheets = {};
for (const name of ['Products','Variants','Size guide','Categories','Examples','START.HERE']) sheets[name] = wb.worksheets.add(name);

function cell(col) { let result=''; for(let n=col;n>0;n=Math.floor((n-1)/26)) result=String.fromCharCode(65+(n-1)%26)+result; return result; }
function setup(name,title,last,widths,note) {
 const sheet=sheets[name];
 sheet.showGridLines=false;
 const range=sheet.getRange(`A1:${last}180`);
 range.format.font={name:'Helvetica Neue',size:10,color:colour.ink};
 range.format.verticalAlignment='center';
 range.format.rowHeight=14;
 sheet.getRange(`B2:${last}2`).format.borders={bottom:{style:'thin',color:colour.line}};
 sheet.getRange('B2').values=[[title]];
 sheet.getRange('B2').format.font={name:'Helvetica Neue',size:14,bold:true,color:colour.teal};
 sheet.getRange('B2').format.rowHeight=23;
 sheet.getRange('B3').values=[[name]];
 sheet.getRange('B3').format.font={color:colour.muted,size:10};
 sheet.getRange('B5').values=[[note]];
 sheet.getRange('B5').format.font={color:colour.muted,size:10,italic:true};
 sheet.getRange('A1:A180').format.columnWidth=2.83203125;
 widths.forEach((px,i)=>sheet.getRange(`${cell(i+2)}1:${cell(i+2)}180`).format.columnWidthPx=px);
 return sheet;
}
function header(sheet,row,labels) {
 const last=cell(labels.length+1);
 const range=sheet.getRange(`B${row}:${last}${row}`);
 range.values=[labels];
 range.format={fill:colour.header,font:{name:'Helvetica Neue',size:10,bold:true,color:colour.ink},horizontalAlignment:'center',verticalAlignment:'center',wrapText:true,rowHeight:14,borders:{bottom:{style:'thin',color:colour.line}}};
}
function table(sheet,name,labels,end) {
 header(sheet,7,labels);
 const last=cell(labels.length+1);
 const t=sheet.tables.add(`B7:${last}${end}`,true,name);
 t.style='TableStyleLight1';
 t.styleOptions={showHeaders:true,showTotals:false,bandedRows:false,bandedColumns:false};
 t.showFilterButton=true;
 sheet.getRange(`B8:${last}${end}`).format.fill=colour.input;
 sheet.getRange(`B8:${last}${end}`).format.wrapText=true;
 sheet.getRange(`B8:${last}${end}`).format.rowHeight=14;
 sheet.freezePanes.freezeRows(7);
 sheet.freezePanes.freezeColumns(name==='ClothingVariants'?3:2);
}
function list(sheet,range,values,title) {
 sheet.getRange(range).dataValidation={
  rule: Array.isArray(values)?{type:'list',values}:{type:'list',formula1:values},
  ignoreBlanks:true,inCellDropDown:true,
  prompt:{title,message:'Choose a value from the list.',show:true},
  errorAlert:{title:'Choose a listed value',message:'Please choose a dropdown value. Ask me to extend the list if needed.',style:'stop',show:true},
 };
}
function numberRule(sheet,range,type,operator,bound,title) {
 sheet.getRange(range).dataValidation={rule:{type,operator,formula1:bound},ignoreBlanks:true,
  prompt:{title,message:type==='whole'?'Enter the number of pieces you actually have. Zero means out of stock.':'Enter a number only, without a currency symbol.',show:true},
  errorAlert:{title:'Check this number',message:type==='whole'?'Use a whole number of zero or more.':'Enter a number greater than zero.',show:true,style:'stop'},
 };
}
function duplicate(sheet,range,start,end,column) {
 sheet.getRange(range).conditionalFormats.addCustom(`AND($${column}${start}<>"",COUNTIF($${column}$${start}:$${column}$${end},$${column}${start})>1)`,{fill:'#FCE6E1',font:{color:'#972F24',bold:true}});
}

const categories=setup('Categories','Your product categories','D',[195,510,160],'Suggested categories only. Rename or add categories before entering products.');
table(categories,'ClothingCategories',['Category name','Examples of items','Your note'],37);
const categoryRows=[
 ['Dresses','Midi dresses, maxi dresses, casual dresses',''],
 ['Kurta sets','Kurta and trouser sets, with the included pieces stated',''],
 ['Co-ord sets','Matching tops and bottoms sold as one set',''],
 ['Tops','Shirts, blouses, T-shirts and tunics',''],
 ['Bottoms','Trousers, jeans, skirts and leggings',''],
 ['Outerwear','Jackets, coats and cardigans',''],
 ['Sarees','Sarees, with blouse-piece details stated',''],
 ['Other','Use only when an existing category does not fit',''],
];
categories.getRange('B8:D15').values=categoryRows;
wb.names.addRange('ClothingCategoryChoices','Categories!$B$8:$B$37');

const productHeaders=['Product ID *','Product name *','Category *','Short description','Fabric *','Fit','Care instructions *','Main photo *','Photo 2','Photo 3','Photo 4','Status *','What is included *','Other details'];
const products=setup('Products','Outfit details','O',[125,220,150,330,190,165,240,220,220,220,220,145,240,270],
 'One row per outfit design. Add prices, sizes, colours and stock in Variants.');
table(products,'ClothingProducts',productHeaders,57);
products.getRange('B8:B57').setNumberFormat('@');
list(products,'D8:D57','ClothingCategoryChoices','Category');
list(products,'M8:M57',['Draft','Review'],'Review stage');
duplicate(products,'B8:B57',8,57,'B');

const variantHeaders=['Product ID *','SKU *','Colour *','Size *','Selling price *','Currency *','Stock quantity *','Colour photo *','Weight (grams)','Other details'];
const variants=setup('Variants','Sizes, colours, prices and stock','K',[125,210,150,120,150,120,150,240,160,275],
 'One row per colour and size. Repeat Product ID, but give each row a different SKU.');
table(variants,'ClothingVariants',variantHeaders,157);
variants.getRange('B8:C157').setNumberFormat('@');
variants.getRange('F8:F157').setNumberFormat('#,##0.00');
variants.getRange('H8:H157').setNumberFormat('#,##0');
variants.getRange('J8:J157').setNumberFormat('#,##0.0');
variants.getRange('F8:H157').format.horizontalAlignment='right';
variants.getRange('J8:J157').format.horizontalAlignment='right';
list(variants,'E8:E157',['XS','S','M','L','XL','XXL','3XL','4XL','5XL','One size','26','28','30','32','34','36','38','40','42','44','46'],'Size');
list(variants,'G8:G157',['NPR','INR','USD','GBP','EUR','AUD'],'Currency');
numberRule(variants,'F8:F157','decimal','greaterThan',0,'Selling price');
numberRule(variants,'H8:H157','whole','greaterThanOrEqual',0,'Stock');
numberRule(variants,'J8:J157','decimal','greaterThan',0,'Weight in grams');
duplicate(variants,'C8:C157',8,157,'C');

const sizes=setup('Size guide','Actual size measurements','L',[125,110,160,100,235,130,130,130,140,140,310],
 'Use real measurements. Circumference goes all the way around; length and sleeve are measured end to end.');
table(sizes,'ClothingSizeGuide',['Product ID *','Size *','Piece measured *','Unit *','Measurement basis *','Bust / chest','Waist','Hip','Length','Sleeve length','Measurement or fit notes'],107);
sizes.getRange('B8:B107').setNumberFormat('@');
sizes.getRange('G8:K107').setNumberFormat('0.0');
sizes.getRange('G8:K107').format.horizontalAlignment='right';
list(sizes,'E8:E107',['cm','in'],'Measurement unit');
list(sizes,'F8:F107',['Garment circumference','Body circumference'],'Measurement basis');
sizes.getRange('G8:K107').dataValidation={rule:{type:'decimal',operator:'greaterThan',formula1:0},ignoreBlanks:true,errorAlert:{show:true,title:'Check the measurement',message:'Enter a real positive measurement. Leave measurements that do not apply blank.',style:'stop'}};

const examples=setup('Examples','Examples only: do not import','K',[135,210,135,110,150,110,115,235,275,160],
 'The products, prices, stock and measurements below are fictional training examples, not your inventory.');
header(examples,7,['Product ID','Product name','Category','Status','What this means']);
examples.getRange('B8:F8').values=[['DEMO-001','Example everyday dress','Dresses','Draft','One design has one Product ID.']];
examples.getRange('B8:F8').format.wrapText=true;
examples.getRange('B8:F8').format.autofitRows();
header(examples,11,['Product ID','SKU','Colour','Size','Selling price','Currency','Stock quantity','Photo file','What this means']);
examples.getRange('B12:J15').values=[
 ['DEMO-001','DEMO-001-BLU-S','Blue','S',1000,'NPR',2,'demo-001-blue-front.jpg','Two blue pieces in size S'],
 ['DEMO-001','DEMO-001-BLU-M','Blue','M',1000,'NPR',3,'demo-001-blue-front.jpg','Three blue pieces in size M'],
 ['DEMO-001','DEMO-001-BLK-S','Black','S',1000,'NPR',0,'demo-001-black-front.jpg','Zero means this option is out of stock'],
 ['DEMO-001','DEMO-001-BLK-M','Black','M',1000,'NPR',1,'demo-001-black-front.jpg','One black piece in size M'],
];
examples.getRange('F12:F15').setNumberFormat('#,##0.00');
examples.getRange('H12:H15').setNumberFormat('#,##0');
examples.getRange('B12:J15').format.wrapText=true;
examples.getRange('B12:J15').format.autofitRows();
header(examples,19,['Product ID','Size','Piece measured','Unit','Measurement basis','Bust / chest','Waist','Length']);
examples.getRange('B20:I20').values=[['DEMO-001','S','Dress','cm','Garment circumference',88,72,110]];
examples.getRange('B20:I20').format.wrapText=true;
examples.getRange('B20:I20').format.autofitRows();
examples.getRange('B22').values=[['This is one product page with four buying options, not four separate outfit pages.']];
examples.getRange('B23').values=[['The filenames above are examples only. No product photos have been supplied or uploaded.']];
examples.getRange('B22:B23').format.font={size:10,color:colour.muted,italic:true};

const guide=setup('START.HERE','Start here | For your agent (and you)','D',[205,580,335],
 'Start with 3 to 5 real outfits. Keep everything in Draft while you prepare it.');
guide.tabColor=colour.teal;
header(guide,7,['Step','What to do','You are done when']);
const steps=[
 ['1. Choose the store','Decide whether clothing gets a separate website or a section of your current site. Choose WhatsApp orders or online checkout.','Store name, ordering method and sales currency are confirmed.'],
 ['2. Pick a small first batch','Choose 3 to 5 outfits you can actually sell. Count the pieces available in each colour and size.','You have the real stock count, selling price and supplier details.'],
 ['3. Choose categories','Use Categories to keep naming consistent. Keep only categories you sell and add any that are missing.','Each outfit has one clear category.'],
 ['4. Add outfit details','Fill one row per design in Products. Assign an ID such as OUT-001. State the fabric, care and exactly which pieces are included.','Every design has a different Product ID and verified product facts.'],
 ['5. Add sizes and colours','In Variants, add one row for every colour and size you offer. Repeat the design ID. Give every row a different SKU, price, currency and stock count.','The same colour-size option is not repeated. Zero stock is entered as 0.'],
 ['6. Record measurements','Fill Size guide using supplier-confirmed or your own measured figures. State the unit, the piece measured and whether the guide describes the garment or the body.','Chest, waist and hip are circumferences. Length is not a circumference.'],
 ['7. Prepare photos','Create a folder named Product photos. Add front, back, close-up and each colour. Use clear filenames such as out-001-blue-front.jpg in the sheet.','Every filename matches a real photo. Colours and details match the outfit.'],
 ['8. Review descriptions','Share the filled workbook and photos with me. I can help write clear product descriptions from the facts you provide and identify missing details.','You have checked every fabric, fit, care, price, colour and included-piece claim.'],
 ['9. Prepare the store','We need category pages, product pages, size and colour selectors, an order flow, and a secure admin import process. The current marketing site has none of these yet.','The clothing store is built and has a private preview. Nothing is published automatically.'],
 ['10. Decide delivery and returns','Confirm delivery areas, delivery fees, accepted payment methods, your dispatch process, and your actual return or exchange rules.','Customers can see the total cost and understand how their order will be handled.'],
 ['11. Test a small import','Keep a backup workbook. I will convert this master workbook to the chosen store format, check IDs and files, then preview 1 or 2 designs with all their variants.','The right photos, category, prices and stock appear for each option on mobile.'],
 ['12. Test ordering','For WhatsApp, check the message includes design, colour, size and quantity, then manually confirm stock and the total. For checkout, test payment, confirmation and stock handling.','A complete test order works. A zero-stock option cannot be sold as available.'],
 ['13. Launch the real batch','After your review, import the remaining checked products and publish the approved real products. Keep the Examples sheet out of every import.','Only approved products are public and each category link works.'],
 ['14. Keep stock current','Update stock after sales, cancellations, returns and restocks. Keep IDs unchanged. Review what a later import will update before approving it.','The website stock and your actual stock agree. The latest workbook is backed up.'],
];
guide.getRange('B8:D21').values=steps;
guide.getRange('B8:D21').format.wrapText=true;
guide.getRange('B8:D21').format.rowHeight=56;
guide.getRange('B8:B21').format.font={bold:true,size:10,color:colour.teal};
guide.getRange('B8:D21').format.borders={insideHorizontal:{style:'thin',color:'#E7ECE9'}};
header(guide,24,['Field or task','How to fill it','Example or check']);
const dictionary=[
 ['Product ID','Your permanent code for one design. Use the same code across Products, Variants and Size guide.','OUT-001. Do not change it when stock or price changes.'],
 ['SKU','Your unique code for one colour-size option. It can include the design ID, colour and size.','OUT-001-BLU-M. Use a different SKU for every option.'],
 ['Category','Pick a name from the dropdown. Add or rename choices in Categories before using them.','Dresses. Avoid Dresses and Dress for the same category.'],
 ['Fabric, fit and care','Use the label, supplier specification or verified details. Leave unknown facts blank and ask the supplier.','Do not describe a blend as pure cotton without confirmation.'],
 ['What is included','List all pieces sold at that price. Mention if items shown in a photo are not included.','Kurta and trousers. Dupatta not included.'],
 ['Colour and size','Enter one colour and one size in each Variants row. One size needs real measurements too.','Blue / M. Never enter S,M,L together in one row.'],
 ['Selling price and currency','Enter the actual amount as a number. Put the three-letter currency in the next column.','1000 and NPR are training examples, not suggested prices.'],
 ['Stock quantity','Enter the number of available pieces for that exact size and colour. Zero is a valid out-of-stock count.','2 means two pieces. Blank means you have not provided a count.'],
 ['Photo fields','Use a photo filename or a direct public image URL. Put additional photos in the separate Photo 2, 3 and 4 columns.','A filename will need its matching file uploaded before publishing.'],
 ['Colour photo','Use a photo of the actual colour for that variant. The same photo can serve multiple sizes of that colour.','A black option must not show only a blue outfit photo.'],
 ['Photo checklist','Use clear lighting, a plain background, front and back views and a close-up of the fabric. Use photos you own or have permission to use.','Keep the actual colour and product details accurate.'],
 ['Size guide','Select cm or in. State garment or body measurements. Measure each piece of a set separately.','A 44 cm flat chest width is an 88 cm circumference. Label consistently.'],
 ['Optional measurements','Leave a measurement blank if it does not apply. Do not make up a size chart or assume all brands use the same sizing.','A sleeveless dress may have no sleeve-length value.'],
 ['Status','Draft means you are still preparing details. Review means you want the product checked. Neither status publishes it.','Only a later approved store import can publish products.'],
 ['Spreadsheet editing','Keep header names and sheet names unchanged. Do not merge entry cells. Use Wrap Text and AutoFit Row Height if long text is hidden.','Filter using the header dropdowns. Sort whole tables, not one column alone.'],
 ['More entry rows','The template includes 50 designs, 150 variants and 100 measurement rows. If you need more, ask me to extend it before you paste below the tables.','Dropdowns and checks currently cover the reserved rows only.'],
 ['Before a bulk import','Excel is the preparation file. It does not upload photos, sync inventory or change a website by itself. Platform-specific headers may be needed.','We will map and convert it for your chosen website or shop platform.'],
];
guide.getRange('B25:D41').values=dictionary;
guide.getRange('B25:D41').format.wrapText=true;
guide.getRange('B25:D41').format.rowHeight=42;
guide.getRange('B25:B41').format.font={bold:true,size:10};
header(guide,44,['Launch check','Your answer','Your note']);
const checks=['Store name and contact details','Ordering method','Sales currency','Delivery areas and fees','Payment methods','Dispatch process','Return and exchange rules','Real photos and size charts','Small import preview reviewed','Test order completed'];
guide.getRange('B45:B54').values=checks.map(x=>[x]);
guide.getRange('C45:D54').format.fill=colour.input;
guide.getRange('B45:D54').format.wrapText=true;
guide.getRange('B45:D54').format.rowHeight=28;
list(guide,'C45:C54',['Not started','In progress','Confirmed'],'Launch check');
guide.freezePanes.freezeRows(7);

wb.recalculate();
console.log((await wb.inspect({kind:'sheet',include:'id,name',maxChars:2000})).ndjson);
console.log((await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!',options:{useRegex:true,maxResults:20},maxChars:1200})).ndjson);
await (await SpreadsheetFile.exportXlsx(wb)).save(path.join(out,'Womens-clothing-product-template.xlsx'));
const views=[
 ['Products','A1:I12','products'],['Products','I6:O12','products-photos'],
 ['Variants','A1:K12','variants'],['Size guide','A1:L12','sizes'],
 ['Categories','A1:D17','categories'],['Examples','A1:K24','examples'],
 ['START.HERE','A1:D22','start'],['START.HERE','A24:D42','fields'],['START.HERE','A44:D55','launch'],
];
for(const [sheetName,range,label] of views) {
 const preview=await wb.render({sheetName,range,scale:1.5,format:'png'});
 await fs.writeFile(path.join(out,`${label}-preview.png`),new Uint8Array(await preview.arrayBuffer()));
}
console.log('Workbook and all sheet previews saved.');
