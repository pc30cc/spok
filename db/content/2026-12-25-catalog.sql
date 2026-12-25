-- RESPOK's real products and solutions, in English (owner, 2026-12-25: the same as WebYar's, only what
-- the app does today). Run once, by hand, on RespokLanding-DB:
-- psql -v finish=ROLLBACK (dry run), then -v finish=COMMIT. It only changes rows that exist.
\set ON_ERROR_STOP on
BEGIN;
UPDATE catalog_categories SET name=$w$By business$w$, updated_at=now() WHERE id='1ca040c1-b533-4ac6-a73e-39bf994cdca0';
UPDATE catalog_categories SET name=$w$By need$w$, updated_at=now() WHERE id='7c4dd7de-a7c5-4de1-af9f-3519c553cf16';
UPDATE catalog_categories SET name=$w$AI & automatic messages$w$, updated_at=now() WHERE id='347572d4-88cd-4235-a902-aa9ba448020d';
UPDATE catalog_categories SET name=$w$Widget & connectors$w$, updated_at=now() WHERE id='83ced0f3-ca10-4dea-96ef-6e2404e8340b';
UPDATE catalog_items SET type='solution', category_id='1ca040c1-b533-4ac6-a73e-39bf994cdca0', slug='ecommerce', icon='ShoppingCart', title=$w$Online stores$w$, short_desc=$w$Answers about price, stock and order status, straight from your store$w$, bullets_json=$w$["Ready-made connectors for WooCommerce and OpenCart", "AI answers about product prices and stock", "Order status for signed-in customers", "Automatic messages on the pages you choose"]$w$, sort_order=0, description=$w$## Shoppers ask before they buy

"Is this size in stock?" "Where is my order?" "How much is shipping?" Most questions a store gets are the same few. RESPOK helps you answer them right away, on the page where they come up.

## Connects to WooCommerce and OpenCart

Install the RESPOK connector and your store is linked. From then on, the AI agent reads product details, prices and stock from the store itself and answers with them.

## Order status without waiting for an operator

A customer who is signed in to your store can ask the agent about their own order. Order details are only shown to the owner of that account.

## Your team steps in when it matters

If the agent doesn't know the answer, or the customer asks for a person, the conversation moves to your team with every earlier message.

## Which plan?

Live chat is in every plan. The AI agent starts with Growth, and store connectors are in Pro.$w$, published=1, updated_at=now() WHERE id='8f1a4424-db3e-46f2-a2e6-7ce9aafc705b';
UPDATE catalog_items SET type='solution', category_id='1ca040c1-b533-4ac6-a73e-39bf994cdca0', slug='hosting', icon='Cloud', title=$w$Hosting companies$w$, short_desc=$w$A WHMCS connector that answers about services, domains and invoices$w$, bullets_json=$w$["Ready-made WHMCS connector", "Answers about each client's services, domains and invoices", "Ticket status inside the chat", "The agent only reads; it never changes anything"]$w$, sort_order=1, description=$w$## The same support questions, every day

Renewal dates, unpaid invoices, domain status, ticket replies. The answers are already in your WHMCS.

## Connects to WHMCS

Install the addon, and a client who is signed in to the client area can ask the AI agent about their own services, domains, invoices, orders and tickets.

## Read-only by design

The agent only reads. It doesn't change a service or pay an invoice. Anything that needs a decision goes to an operator.

## Answers from your own articles

Add your how-to articles to the RESPOK knowledge base and the agent uses them for technical questions.

## Which plan?

The WHMCS connector is in Pro.$w$, published=1, updated_at=now() WHERE id='0585374c-0e95-43c7-a3b2-6985c183b6e3';
UPDATE catalog_items SET type='solution', category_id='7c4dd7de-a7c5-4de1-af9f-3519c553cf16', slug='ai-support', icon='Bot', title=$w$Round-the-clock answers$w$, short_desc=$w$AI answers from your own content, even when your team is offline$w$, bullets_json=$w$["Learns from articles, Q&A, files and your web pages", "Test answers before you switch it on", "Hands over to an operator with the full conversation", "A clear monthly credit in each plan"]$w$, sort_order=0, description=$w$## When nobody is at the desk

Customers ask at night and on weekends too. The RESPOK AI agent answers on the spot, so questions don't wait until morning.

## It learns only from your content

Give it your articles, Q&A pairs, text and PDF files, and pages of your website. Before you switch it on, ask it questions in the playground and check the answers.

## It steps aside when it should

You decide when a conversation goes to a person. The operator sees every earlier message, so the customer doesn't have to repeat anything.

## What if the credit runs out?

Each plan has a set monthly AI credit. When it's used up, conversations go to your team and the chat keeps working.

## Which plan?

The AI agent is in Growth and Pro.$w$, published=1, updated_at=now() WHERE id='9958e765-2083-40d5-ae60-46e2a165ae75';
UPDATE catalog_items SET type='solution', category_id='7c4dd7de-a7c5-4de1-af9f-3519c553cf16', slug='support-team', icon='Headphones', title=$w$Support teams$w$, short_desc=$w$Every conversation in one inbox, shared out automatically$w$, bullets_json=$w$["Conversations assigned to operators automatically", "Telegram next to your website chat", "Internal notes, tags and saved replies", "Each operator's activity and average rating"]$w$, sort_order=1, description=$w$## Every conversation has an owner

A new conversation goes to the operator with the lightest load, or to each operator in turn. Returning customers go back to the same operator when possible.

## Website chat and messengers side by side

Website and Telegram messages arrive in one inbox. WhatsApp and Instagram join them in Pro.

## Work together

Leave internal notes, add tags, and pass a conversation to a colleague or another department. Team chat is in the same dashboard.

## On the devices you use

RESPOK runs in the browser and has apps for Android, Windows and Mac.

## Simple reports

See each operator's replies, resolved conversations and average customer rating for the last 1, 7 or 30 days.

## Which plan?

The inbox and Telegram are in every plan. Automatic assignment and team chat start with Growth.$w$, published=1, updated_at=now() WHERE id='2dc40c0b-4652-42d2-afb4-bf194897f179';
UPDATE catalog_items SET type='solution', category_id='7c4dd7de-a7c5-4de1-af9f-3519c553cf16', slug='site-calls', icon='Phone', title=$w$Calls from your website$w$, short_desc=$w$Customers start a voice or video call from the browser, with nothing to install$w$, bullets_json=$w$["Voice and video calls in the browser", "A call queue that shows the customer's place", "Call recording and archive", "Answer from the dashboard or the apps"]$w$, sort_order=2, description=$w$## When typing isn't enough

Some questions are solved faster with a short conversation. The customer presses the call button and talks to your team right from the browser.

## No phone number, nothing to install

The call runs over the internet, on the same page. The customer doesn't install an app or dial a number.

## Call queue

If every operator is busy, the customer waits in a queue and sees their place in it.

## Call recording

Switch recording on when you need it and listen to calls later.

## Which plan?

Calls are in Pro, with 1,000 call minutes a month.$w$, published=1, updated_at=now() WHERE id='ef2d0736-e1a7-41b8-9222-c05a5685c80f';
UPDATE catalog_items SET type='product', category_id='396ae1fe-8923-4755-97a3-dc28ed2fe786', slug='live-chat', icon='MessageSquare', title=$w$Live chat$w$, short_desc=$w$Real-time conversations with your website visitors$w$, bullets_json=$w$["Messages arrive instantly in the dashboard and apps", "Each customer's earlier conversations", "Photos and files", "Conversations shared out between operators"]$w$, sort_order=0, description=$w$## What live chat does

A small widget sits on your website. Visitors ask their question and your team answers right away from the web dashboard or the apps.

## Setup

Paste one snippet before the closing body tag of your site. With WooCommerce, OpenCart or WHMCS, the connector adds the widget for you.

## When your team is away

Set your business hours. Outside them, visitors leave a message and their contact details so you can reply later.

## After the conversation

When a conversation is closed, the customer can rate it from one to five and leave a comment.

## Which plan?

Live chat is in every plan, including Free. File sharing, business hours and automatic assignment start with Growth.$w$, published=1, updated_at=now() WHERE id='bd4016c8-25aa-44bf-8f2e-f4c91f607880';
UPDATE catalog_items SET type='product', category_id='396ae1fe-8923-4755-97a3-dc28ed2fe786', slug='video-call', icon='Video', title=$w$Voice and video calls$w$, short_desc=$w$Calls in the browser, with nothing to install$w$, bullets_json=$w$["Voice and video calls in the browser", "A call queue that shows the customer's place", "Call recording and archive", "Answer from the dashboard or the apps"]$w$, sort_order=1, description=$w$## One button to call

Customers start a voice or video call from your website. There is no app to install and no separate link.

## Call queue

When no operator is free, the customer waits in a queue and sees their place in it.

## Call recording

Switch recording on when you need it and listen to calls later.

## Which plan?

Calls are in Pro.$w$, published=1, updated_at=now() WHERE id='8708a001-ca0d-4028-844d-2df8d4fe9bc7';
UPDATE catalog_items SET type='product', category_id='396ae1fe-8923-4755-97a3-dc28ed2fe786', slug='multichannel', icon='Share2', title=$w$Messengers in one inbox$w$, short_desc=$w$Telegram, WhatsApp and Instagram next to your website chat$w$, bullets_json=$w$["Telegram in every plan", "WhatsApp and Instagram in Pro", "Reply from one shared inbox", "A Gmail inbox in the same dashboard"]$w$, sort_order=2, description=$w$## Every message in one place

Messages from Telegram, WhatsApp and Instagram sit next to your website chat. Your team replies from there and the customer gets the answer in the messenger they used.

## Setup

For Telegram, create a bot and connect it in the dashboard. WhatsApp and Instagram need a Meta business account.

## Email

You can connect Gmail too. Emails have their own inbox in the same dashboard.

## Which plan?

Telegram is in every plan. WhatsApp, Instagram and the email inbox are in Pro.$w$, published=1, updated_at=now() WHERE id='d0273e79-117f-4ba3-9b72-5988b8153963';
UPDATE catalog_items SET type='product', category_id='347572d4-88cd-4235-a902-aa9ba448020d', slug='ai-assistant', icon='Sparkles', title=$w$AI agent$w$, short_desc=$w$Automatic answers from your own content$w$, bullets_json=$w$["Learns from articles, Q&A, files and your web pages", "A playground to test it before you switch it on", "Hands over to an operator with the full conversation", "Draft replies for operators"]$w$, sort_order=0, description=$w$## What the agent does

It answers customer questions from the content you give it, at any hour.

## What it learns from

Knowledge base articles, Q&A pairs, pages of your website, and text and PDF files.

## When it hands over

When it doesn't know the answer, when the customer asks for a person, or when a rule you set says so. The operator sees every earlier message.

## Help for operators

With one click an operator gets a draft reply to edit and send. This is in Pro.

## Which plan?

The AI agent is in Growth and Pro, each with its own monthly credit.$w$, published=1, updated_at=now() WHERE id='346e1233-9675-467f-a750-aa908d7e5483';
UPDATE catalog_items SET type='product', category_id='347572d4-88cd-4235-a902-aa9ba448020d', slug='automation', icon='Zap', title=$w$Automatic messages$w$, short_desc=$w$The right moment, before the visitor leaves$w$, bullets_json=$w$["By page and time on page", "By how far they scroll", "On exit intent, on desktop", "Different for new and returning visitors"]$w$, sort_order=1, description=$w$## The right message at the right moment

Set a rule for when the widget should start the conversation, for example when someone has been on your pricing page for a minute.

## What can trigger a message

- Opening a page
- Time spent on a page
- How far the visitor scrolls
- A period without activity
- Moving to leave the page, on desktop

## Who sees it

Limit a message to certain pages, a device type, a traffic source, or new or returning visitors.

## What it doesn't do

These messages appear on your website only. RESPOK does not send marketing emails or text messages.

## Which plan?

Automatic messages start with Growth.$w$, published=1, updated_at=now() WHERE id='7dde78a4-300b-4c15-b23c-3a1baeca142f';
UPDATE catalog_items SET type='product', category_id='83ced0f3-ca10-4dea-96ef-6e2404e8340b', slug='widget', icon='Palette', title=$w$Customizable widget$w$, short_desc=$w$Your colors, your logo, your side of the page$w$, bullets_json=$w$["Your colors and logo", "Left or right side of the page", "One snippet of code to install", "Remove the RESPOK name in Pro"]$w$, sort_order=0, description=$w$## Made to match your site

Change the widget's color, logo and welcome message from the dashboard. You don't need a developer.

## Where it sits

Put the widget on the left or the right, so it doesn't cover other buttons on your site.

## Pre-chat form

Ask for a name, email or phone number before the chat starts.

## Setup

One snippet before the closing body tag. It works on any website where you can add code.

## Which plan?

The widget is in every plan. Changing its look, your logo and the pre-chat form start with Growth.$w$, published=1, updated_at=now() WHERE id='ee34af05-147e-46dd-952b-5f17b53b91f0';
UPDATE catalog_items SET type='product', category_id='83ced0f3-ca10-4dea-96ef-6e2404e8340b', slug='store-integrations', icon='ShoppingCart', title=$w$Store and WHMCS connectors$w$, short_desc=$w$WooCommerce, OpenCart and WHMCS$w$, bullets_json=$w$["Ready-made WooCommerce connector", "Ready-made OpenCart connector", "Ready-made WHMCS connector", "AI answers from your store's data"]$w$, sort_order=1, description=$w$## No coding

Install the connector and link your store to RESPOK.

## WooCommerce and OpenCart

The AI agent answers about product details, prices and stock. Signed-in customers can also ask about their own orders.

## WHMCS

Clients ask about their own services, domains, invoices, orders and tickets. The agent only reads the data.

## Which plan?

Store connectors are in Pro.$w$, published=1, updated_at=now() WHERE id='6676e5b0-006a-4058-98fc-19f5096b35e9';
UPDATE catalog_items SET type='product', category_id='a8fe74ba-91b9-45d4-8915-20ebbf7d33cf', slug='crm', icon='Users', title=$w$Contacts$w$, short_desc=$w$A profile and conversation history for every customer$w$, bullets_json=$w$["A profile with contact details for each customer", "Earlier conversations", "Tags and internal notes", "Import and export your contact list"]$w$, sort_order=0, description=$w$## One profile per customer

Name, contact details, earlier conversations and your team's notes, on one page.

## Tags and notes

Group contacts with tags and leave notes only your team can see.

## Import and export

Bring in your current customer list and export it as CSV whenever you like.

## Which plan?

Contact management, import and export start with Growth.$w$, published=1, updated_at=now() WHERE id='683c2af7-f251-462e-b3f2-d66cd22812b0';
UPDATE catalog_items SET type='product', category_id='a8fe74ba-91b9-45d4-8915-20ebbf7d33cf', slug='analytics', icon='BarChart3', title=$w$Reports$w$, short_desc=$w$Team activity, customer ratings and website traffic$w$, bullets_json=$w$["Replies and resolved conversations per operator", "Average customer rating", "Daily conversation chart", "Website traffic"]$w$, sort_order=1, description=$w$## Each operator's work

See replies, assigned conversations and resolved conversations for each person over the last 1, 7 or 30 days, and export them as CSV.

## Customer ratings

Customers rate a conversation from one to five when it ends. You see the average for each operator, and for the AI agent separately.

## Conversation trend

A daily chart of the last two weeks shows which days were busiest.

## Website analytics

Where visitors come from, which pages they see and which device they use. Website analytics is in Pro.$w$, published=1, updated_at=now() WHERE id='2f19b57e-895a-4d73-b9e7-9ad22e7cb4ba';
-- No free trial since 2026-12-25 (new sign-ups start on Free): the site's sign-up button and texts.
UPDATE settings SET setting_value = jsonb_set(jsonb_set(jsonb_set(setting_value::jsonb,
    '{auth,signupLabel}', '"Start free"'),
    '{seo,metaDescription}', '"RESPOK adds live chat, voice and video calls and an AI agent to your website, with one shared inbox for your team. Free to start, installed with one line of code."'),
    '{localization,english}', (setting_value::jsonb #> '{localization,english}')
      - 'راه‌کارهای اختصاصی رسپاک برای فروشگاه‌های اینترنتی، کسب‌وکارهای خدماتی، استارتاپ‌ها، آموزش آنلاین و آژانس‌های املاک.'
      - 'محصولات رسپاک برای صنایع مختلف، از فروشگاه اینترنتی تا آموزش آنلاین، به‌صورت اختصاصی چیده می‌شوند.'
      - 'رسپاک برای هر صنعت به شکل متفاوتی به کار می‌آید. راه‌کار اختصاصی حوزه فعالیت خودتان را ببینید.'
      - 'راه‌کارها | راه‌حل رسپاک برای هر صنعت | رسپاک')::text, updated_at = now()
 WHERE setting_key='site_settings';
SELECT type, sort_order, slug, title, length(description), updated_at::date FROM catalog_items ORDER BY 1, category_id, 2;
SELECT 'untouched', count(*) FROM catalog_items WHERE updated_at < now();
SELECT 'estate left', (SELECT count(*) FROM catalog_items c WHERE c::text ~* 'estate') , (SELECT count(*) FROM settings s WHERE s.setting_value ~ 'املاک');
SELECT setting_value::jsonb #>> '{auth,signupLabel}', length(setting_value), (SELECT count(*) FROM jsonb_object_keys(setting_value::jsonb #> '{localization,english}')) FROM settings WHERE setting_key='site_settings';
:finish;
