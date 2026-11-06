import {item} from './library';
import {ContentItem} from './types';
type Thread=[string,string,string,string[]];
const threads:Thread[]=[
 ['The blue envelope','Tess Albright','2025-06-03',[
 'Your receipts are in the blue envelope. The envelope is not recycling. I have written RECEIPTS on both sides. Please acknowledge its existence.',
 'I acknowledge the blue envelope. I respect the blue envelope. I would never put a sacred production artifact next to a pile of junk mail. Again.',
 'Thank you. Jules needs his last invoice paid before Friday. His headphones broke and he is mixing on the speakers in his kitchen.',
 'Paid. I added the extra hour he was too polite to invoice. Can the budget survive buying him headphones? I can survive fewer delivery noodles.',
 'Yes. We can buy headphones. We cannot buy another decorative microphone that you claim sounds different because it is green.',
 'It does sound different. It sounds green. I accept your budget decision under protest. Please tell Jules the headphones are coming.'
 ]],
 ['A porch update','Marion Vale','2025-06-08',[
 'Dear Wren, the new boards are in. You asked us to tell you when the porch was done. I sat outside for the first time yesterday.',
 'Mrs. Vale, this is the best email I have had all week. Would you mind if we shared that the repairs are finished in our Season 1 update?',
 'Of course. Please say the neighbors helped. It was not only the fund. People brought soup and nails and a radio. The radio was important.',
 'I will say that. We spent six episodes asking what happened and you keep reminding me to ask what happened afterward. Thank you.',
 'My grandson says the files you sent are too large for his phone. Would there be a smaller version? I am sorry to be a nuisance.',
 'You are never a nuisance. I am the person who sent a zip file the size of a small moon. A smaller copy is attached. Enjoy the porch.'
 ]],
 ['The scarf','Diane Castellano','2025-06-12',[
 'Sweetheart, no birthday presents this year. I have everything I need. The desert-print scarf in that shop was very pretty but please do not spend money.',
 'Mom, you have included the exact item and location of the present you do not want. This is a sophisticated operation. How is the lemon tree dispute?',
 'Pam says the branches on my side belong to me. I think she is trying to make me take the lemons so she does not have to pick them.',
 'Take the lemons. You can send me a picture of yourself wearing absolutely no new scarf next to your legally acquired fruit.',
 'You sound tired. Are you sleeping? You do not need to answer that like I am interviewing you. I am asking because I am your mother.',
 'Some. Not enough. I ate actual lunch today and I am going to a meeting tonight. I love you. Please send a picture of the dog you keep calling a terrier.'
 ]],
 ['Hosting renewal','Low Tide Hosting','2025-06-17',[
 'Your annual plan renews next month. Your current archive contains Season 1 and the Season 2 trailer. Check your billing details before renewal.',
 'Hi, does your independent producer discount still apply? We are still independent and even more producer-shaped than last year. Thanks, Wren.',
 'The discount remains active. You can reduce storage usage by removing duplicate masters, but we recommend preserving original recordings offline.',
 'Originals stay offline. Learned that one the embarrassing way. Can the listener archive remain accessible if we move the new season to the monthly plan?',
 'Yes. Existing episodes will remain available as long as the account is active. Your custom domain and RSS feed do not change.',
 'Great. Keep us annual. I have decided a predictable invoice is less frightening than a monthly surprise. Please send the receipt to Tess as well.'
 ]],
 ['Kitchen window','Building Manager','2025-06-24',[
 'We received your maintenance request concerning the kitchen window. Can you describe the noise and confirm whether water is entering the apartment?',
 'The noise is like a tiny unhappy flute. No water yet. I can provide an audio recording, but I suspect that would make this email stranger.',
 'An audio recording is not necessary. The contractor can attend Wednesday between ten and noon. Please let us know if you will be home.',
 'I will be home. I will put a sign on the microphone so nobody thinks it is part of the fault. Thank you for fitting this in.',
 'The contractor replaced the lower seal. Please monitor it during the next rain. We have closed the ticket provisionally.',
 'The unhappy flute has retired. It rained last night and everything stayed dry. Please pass along my thanks. This is a wonderfully boring email to send.'
 ]],
 ['Headphones','Jules Chen','2025-07-02',[
 'The new headphones arrived. I do not know how to say thank you without making it awkward. They are much better than my old ones.',
 'You can say thank you by invoicing your real hours. Also please do not send a photo of the broken ones. I am not ready for that grief.',
 'I heard a chair squeak under the witness pause in the last episode. Should I remove it? I can probably repair the room tone around it.',
 'Leave the chair. Remove the fridge. The chair tells you a person is sitting there. The fridge tells you I forgot to switch off the fridge.',
 'That is a surprisingly useful distinction. I am adding it to my notes. Could you listen to the first forty seconds of the new opening?',
 'Listened. It is good. You do not need to preface every mix with an apology. Let the listener hear it before you tell them what is wrong.'
 ]],
 ['Your library holds','Multnomah County Library','2025-07-09',[
 'Oral History and the Public Record is ready for pickup. Your hold will remain at the desk for seven days. Bring your library card.',
 'Hello, I am out of town until Monday. Could you hold it one extra day? I promise this is for a real project and not another imaginary balcony garden.',
 'We can extend the hold until Monday evening. The gardening book on your account is due before then and cannot be renewed again.',
 'The gardening book has become part of the room, which is not a legally recognized reason to keep a library book. Returning it Monday. Thank you.',
 'Thank you. The extension has been applied. We hope your project goes well. Balcony gardens can still happen with very little space.',
 'That is more optimism than my basil deserved. Book returned. New book collected. Thank you for being the institution that actually replies to my emails.'
 ]],
 ['Moon Rabbit Thursday','Sam','2025-07-16',[
 'Thursday. Eight o’clock. I have already put your name down, so any argument will need to be addressed to the karaoke clipboard, not me.',
 'The clipboard and I have a long and complicated history. Is the kitchen still doing the terrible fries? I am asking for nutritional reasons.',
 'The fries are terrible and available. Tess is coming after work. You are under no obligation to sing anything that requires vocal range.',
 'Good. I have no range. I have commitment. Mom says if I call during the chorus again she needs advance warning to put her hearing aids in.',
 'Your mother is invited remotely. Please charge your phone. Last time the performance died before the dramatic key change and it felt rude.',
 'Phone charged. Water ordered in advance. I will leave the edit at seven. If you see me online after seven you have permission to say something irritating.'
 ]],
 ['Press photographs','Tess Albright','2025-07-23',[
 'The local festival needs two photographs and a fifty-word description. Please send photographs where we both look employed. The bar photo is not one.',
 'What about the studio photo? You have the expression of someone who just heard me name an episode Fish Crimes. It accurately represents our process.',
 'I am not sending that photo to a festival. My scar looks like you tried to remove my eyebrow with a pencil. Use the one outside the library.',
 'Nobody is removing your eyebrow. The library one is attached. Description below. I kept it to fifty words by deleting all my little editorial anxieties.',
 'Received. You left the phrase “a devastating examination” in the copy. We talked about this. It is a show, not a weather event.',
 'Changed to “independent reporting.” Less dramatic, much more defensible. If anyone asks, the devastating examination is what happens when I open our budget.'
 ]],
 ['Travel receipts','Ember & Salt Accounts','2025-07-30',[
 'We found a receipt in the till with your email written on the back. Devan asked us to send a copy. Please find the itemized dinner receipt below.',
 'Thank you. Nothing sinister, I promise. I thought the dinner might count as a production meeting. It mostly consisted of me talking about a microphone.',
 'Devan says that accurately describes the dinner. He has also asked us to clarify that the burnt edge on the bread was intentional.',
 'Please tell him his artistic bread has my full support. The receipt is perfect. The accountant can decide whether my inability to stop working is deductible.',
 'Message passed on. We can provide a duplicate if needed. The original has been filed under your name rather than the name of the podcast.',
 'Thanks again. I will try eating a meal without writing an expense note on it sometime. Apparently other people do this regularly and find it restful.'
 ]],
 ['Archive appointment','Port Ellery Historical Society','2025-08-05',[
 'We can make the school notebooks and festival photographs available on Tuesday. The cannery materials are incomplete. Please bring identification and a pencil.',
 'Thank you. May I photograph the notebooks for reference? I am especially interested in ordinary details, not just the material attached to the missing-person file.',
 'Reference photographs are permitted without flash. Publication requires separate permission. Some pages include other children’s names, so please crop those if reproducing.',
 'Understood. I will keep the full reference scans private and send any proposed publication images for clearance. I appreciate you keeping this material safe.',
 'The notebook with the lantern drawings is particularly fragile at the spine. Please ask our volunteer to turn the pages. She remembers the family.',
 'I will. I am not treating this as a ghost story. If your volunteer would rather not speak on tape, we can talk without recording anything.'
 ]],
 ['Microphone stand return','Sound Barn','2025-08-12',[
 'Your return request has been approved. Please include all components and the order slip. The stand must be packed securely to avoid damage in transit.',
 'All components are present except my dignity, which rolled under the couch when the stand slowly folded during an interview. Is dignity required for a refund?',
 'Dignity is not listed among the original components. Please include the tightening knob. That part is required and often omitted from returns.',
 'The tightening knob is packed. I admire the precision of your answer. The interviewee also admired it, though she mostly admired watching me lose an argument with gravity.',
 'The return has arrived and your refund has been processed. Allow three to five business days for your bank to show the credit.',
 'Received. For what it is worth, your support team was excellent. Please put the phrase “gravity-compatible” on the next version. I would pay extra.'
 ]],
 ['The house key','Sam','2025-08-19',[
 'I checked the mail while you were away. One electricity bill, a flyer, and a catalog with an implausible number of cardigans. All on the kitchen table.',
 'Thank you. I keep almost writing “feed Professor” at the end of these requests. Habits are weird. I am grateful you do not make it a thing.',
 'He would have wanted the cardigans investigated. Also the kitchen plant is alive. This feels like information you will be pleasantly surprised by.',
 'My plant has a better support network than most institutions. Please keep the mail key. Tess has the door code if you ever cannot reach me.',
 'Key stays with me. Do you want company when you get back? No plan required. I can sit on the couch and complain about the news.',
 'Yes, actually. Tuesday after the meeting? I will buy the kind of biscuits you like and pretend that counts as hosting. Thank you for asking.'
 ]],
 ['Season 2 trailer captions','Jules Chen','2025-08-26',[
 'Captions are attached. I have marked two unclear words in the harbor tape. I did not want to guess at someone’s name. Can you check against your notes?',
 'Correct decision. It is a place name, not a person. Wharf Row. I have added pronunciation notes and the archive reference in the margin.',
 'Thank you. Should the captions include the bicycle bell? It is quiet but it matters to how the scene feels. I can mark it as background.',
 'Include it. Include the band too. We keep describing the night as silence and it was a festival. It was loud. That matters.',
 'Updated. The transcript is readable on mobile now. Tess asked for more space between speakers and she was right. I have left the revision history intact.',
 'Looks good. Keeping the revision history is a good habit. I am emailing this sentence to myself because I am very good at giving advice I need.'
 ]],
 ['Your donation receipt','Community Room Fund','2025-09-02',[
 'Thank you for supporting the community room. Your contribution helps cover rent, tea, coffee, and the accessible entrance. This email is your receipt.',
 'Please put my contribution toward the coffee if you can. I know that is less noble than the accessible entrance but the old pot has experienced enough.',
 'We do not allocate individual donations, but the new coffee pot is already on order. The accessible entrance has also been repaired. Both matter.',
 'Both matter. You are right. Let me know if you need help setting up on Thursday. I can arrive early and bring decaf nobody will admit they want.',
 'Thursday setup would be helpful. The key is with the Tuesday chair. Please remember not to lock the south entrance during the meeting.',
 'Noted. South entrance stays open, coffee stays on, nobody needs to earn the chair. I have written it down in the notebook that is less chaotic than my other notebook.'
 ]],
 ['A correction','Low Tide listener','2025-09-10',[
 'In Episode 1 you say the lanterns were launched from the jetty. My father remembers the inner pier. The jetty was too slippery for the little kids.',
 'Thank you. The town archive agrees with your father. We will correct the transcript and add a note to the next episode. Would he be willing to explain the layout?',
 'He would, but not on tape. He is tired of people asking whether he saw the girl. He did not. He was packing away the folding tables.',
 'He does not need to answer that question for us. We can talk about tables and lanterns. People’s ordinary memories are evidence too. I can call whenever suits.',
 'He says Sunday afternoon. He has drawn you a map. I am warning you now that the map includes where he bought his favorite boots.',
 'The boot shop is welcome. A real town has boot shops. We do not have to erase everything ordinary to explain something terrible. Thank you both.'
 ]],
 ['The green chair','Tess Albright','2025-09-17',[
 'I found a chair for the studio. Before you say anything, it is vintage. It is not moldy. I have checked. It needs two people to move it.',
 'You have introduced the word moldy before I asked a question. This feels like a defense prepared in advance. What color is the alleged chair?',
 'Green. A good green. Not the green of your microphone, which is an insult to furniture. Sam can help on Saturday if you are still in town.',
 'In town. Available for chair crimes. I will bring the straps. If there is even one mushroom we are taking it to the curb and calling it rewilding.',
 'No mushrooms. I am sending photographs as proof. The seller also has a lamp but I know better than to ask for permission on two objects at once.',
 'The chair is approved by the furniture tribunal. Lamp pending further evidence. I hate that I am looking forward to this more than I am looking forward to editing.'
 ]],
 ['Guest consent form','Nora Bell','2025-09-24',[
 'I have read the consent form. Can I ask you not to use the part where I talk about my father? I said more than I meant to. I am sorry.',
 'You do not need to be sorry. That section is out. I will send the edited excerpt before it goes anywhere. Nothing personal is worth making you feel unsafe.',
 'Thank you. The bit about the cannery shifts is fine. I want that part heard. He worked there for thirty years and people forget what the hours were.',
 'We will keep the shift material and remove the family section. I have marked the change in both the transcript and the audio notes so nobody restores it accidentally.',
 'I listened to the excerpt. Yes, that is what I meant. You made me sound less nervous than I felt. I appreciate the chance to hear it first.',
 'You sounded like a person remembering something difficult. There is nothing wrong with that sound. Thank you for trusting us. I will let you know when the episode is ready.'
 ]],
 ['Coffee subscription paused','Roost Coffee','2025-10-01',[
 'Your coffee subscription is paused until next month. The next delivery will not be charged. You can restart or change the quantity from your account.',
 'Thank you. I have accidentally accumulated enough beans to finance a small breakfast economy. Can I change the quantity without starting a new subscription?',
 'Yes. Choose one bag rather than three in your account settings. We recommend checking the next ship date before you confirm the change.',
 'One bag selected. The ship date is correct. I have learned an important lesson about shopping while tired, though I suspect the lesson will not survive a sale.',
 'The change is confirmed. We hope you enjoy the coffee you already have. If you need brewing advice, our guide is included below.',
 'My brewing method is “make the noise stop in my head,” but I will read the guide. Thank you for being so kind about a completely self-inflicted bean problem.'
 ]],
 ['Professor’s page','Diane Castellano','2025-10-08',[
 'I looked at the page you made for Professor again. The photo where he is on the router is my favorite. He looks very important.',
 'He was head of network security. Mostly he secured the network by sitting on it until it got too hot. The page is staying up. I paid the domain for another year.',
 'I still have the picture you sent when you first brought him home. He was all ears. Do you want me to scan it properly instead of photographing the photograph?',
 'Yes please. No rush. I keep finding little versions of him in different people’s phones. It makes him feel both more gone and less gone. Strange trick.',
 'The scan is attached. You do not have to make a joke about it. I know you miss him. You are allowed to tell me that without making me laugh first.',
 'I miss him. There. No punchline. Thank you for keeping the picture, Mom. I will call Sunday. We can talk about him or about lemons or about absolutely nothing.'
 ]],
 ['Invoice revision','Jules Chen','2025-10-15',[
 'Revised invoice attached with all the hours included. This is more money than the last version. I am saying that before you open it so it is not a surprise.',
 'Opened. Approved. Work costs money, Jules. You do not need to apologize for having done it. The surprise would be you paying your own rent with exposure.',
 'Thank you. I am still figuring out what is normal. Other places told me the first version of a mix counted as practice and only the final version was billable.',
 'That is not practice. That is work they do not want to pay for. Please keep copies of those emails. You are allowed to get paid while learning things.',
 'Tess said you would say that. Payment arrived. I am buying groceries that are not instant noodles. It feels like an administrative milestone.',
 'A good one. Please keep the receipt only if it is somehow a production expense, which I hope it is not. Eat something green. I should follow this advice too.'
 ]],
 ['Gym membership','CorePDX','2025-10-22',[
 'We noticed you have not visited recently. Your membership remains active. If your circumstances have changed, we can help with a pause or cancellation.',
 'Hi, my circumstances are that I walk everywhere and have not touched the exercise bicycle since March. Can I switch to a day-pass arrangement?',
 'We can cancel the monthly renewal and retain your account for day passes. There is no cancellation fee. Would you like that change from the next billing date?',
 'Yes please. I appreciate a cancellation process that does not require me to fight three people and a fax machine. Next billing date works.',
 'The change will take effect after your current term. Your final monthly receipt will be emailed. We hope to see you again when it suits you.',
 'Thank you. I may come in when it rains too hard for a walk, which is a very large portion of Portland. Have a good week, and thank you for making this simple.'
 ]],
 ['Lunch after the recording','Tess Albright','2025-11-03',[
 'You cannot record three interviews on coffee and the idea of a banana. I am bringing lunch. Do not tell me you are fine. Tell me whether you want soup.',
 'Soup. I am fine in the general philosophical sense, which does not mean I have remembered that bodies require materials. Thank you. There are clean bowls somewhere.',
 'I am bringing bowls. The fact that you said somewhere is why. Is the new tape difficult or just difficult to clean up? Those are different kinds of lunch.',
 'Both. Mostly difficult to know what to ask next. I do not want to make someone’s worst memory into a clever opening. Sometimes I worry that is the whole job.',
 'It is not the whole job if you keep worrying about it. We can cut the opening. We can eat soup. One of those is more urgent right now.',
 'You are right. The opening can wait. I am putting the recorder away and clearing the table. Please ignore the postcards arranged like a geographical accusation.'
 ]],
 ['Thanksgiving plans','Diane Castellano','2025-11-12',[
 'No pressure about Thanksgiving. I know travel is expensive. Pam and I are doing a small dinner, and we can put you on the screen if you stay home.',
 'I am staying in Portland, but I want the screen invitation. Tess is making something that she claims is a pie. Sam is bringing something he refuses to identify.',
 'That sounds like a dinner. Make sure you have something to drink that you like. Not just water because someone forgot to think of it.',
 'I have the fancy ginger thing. Tess remembered before I did. Nobody is making it a special event, which is the nice version of people remembering.',
 'Good. I will call at four your time. I will not ask you to explain your whole season to Pam, though she keeps saying she has theories.',
 'Please let Pam have theories. Everyone else does. Tell her the actual dinner is about whether Sam has attempted to bake bread again. That mystery has higher stakes.'
 ]],
 ['Backup verification','Cloudnest Storage','2025-11-19',[
 'Your backup completed with three files excluded because they were open in another program. The original files remain on your device. Review the report for details.',
 'Can I stop backup from trying to sync the recording scratch folder? It changes every few seconds and the status light is starting to feel judgmental.',
 'Yes. Add the scratch folder to exclusions. This affects future backups only. Existing cloud copies remain until you remove them manually.',
 'Done. I am keeping the important original recordings on separate storage as well. Can you confirm that excluding a folder does not delete the local version?',
 'Confirmed. An exclusion prevents upload and does not delete local files. Deletions initiated remotely are recorded separately in the activity report.',
 'Thank you. I have saved that explanation because my ability to understand syncing collapses after midnight. The light is quieter now. We are all happier.'
 ]],
 ['December room booking','Community Room Coordinator','2025-12-03',[
 'The community room schedule is unchanged for December. Tuesday and Thursday meetings remain at seven. Please tell us if a chair cannot attend over the holidays.',
 'I can cover the Thursday slot if needed. I am staying in town. Please do not count on my baking, but I can reliably acquire a packet of biscuits.',
 'Biscuits are welcome. We need someone to check the south entrance before people arrive. The new ramp lighting occasionally trips its timer.',
 'I can check it. Nobody should have to wait outside because the building forgot they exist. I will bring a flashlight and tell you if the timer is being strange.',
 'Thank you. A volunteer will meet you with the spare key. There is no requirement to stay afterward if you have other commitments.',
 'I will stay to stack chairs. It is one of the few tasks in my week where the finished version is visibly better than the unfinished version. Very satisfying.'
 ]],
 ['An unwanted parcel','Dr. Lena Okafor · memo delivery','2025-12-30',[
 '[Voice memo transcript] Wren, I heard your recording. Keep the packaging and ask the pharmacy for the consultation record. You do not need to handle this alone.',
 '[Voice memo transcript] I have the box on the table. I keep looking at it like it is going to explain itself. I did not order it. I know I did not.',
 '[Voice memo transcript] Then write that down exactly. You do not have to turn uncertainty into an accusation. Contact the pharmacy and keep the response.',
 '[Voice memo transcript] Done. I am going to the meeting first. I want an ordinary room with ordinary people before I try another support form.',
 '[Voice memo transcript] That sounds sensible. Call someone you trust if you feel unsafe. I am glad you told me. We will speak again tomorrow.',
 '[Voice memo transcript] Thank you. Tess is coming over with food. I am trying to let that be enough for tonight. I do not keep medicine here. You know that.'
 ]],
 ['Two years','Diane Castellano','2026-01-19',[
 'Two years. I know it is your day and not mine, but I am proud of you. I am proud on ordinary days too. This is just a day I know how to mark.',
 'Thank you, Mom. I got the chip. I took about forty pictures of a little circle on a table because I could not figure out how to photograph what it means.',
 'Send me all forty. I am your mother. Repetition is one of the services I provide. Did you go out for dinner afterward?',
 'Tess brought soup. Sam brought a cake with a cat on it that looked legally distinct from every cat I have ever seen. It was perfect.',
 'That is a very good dinner. Keep one photograph for me at full size. Do not compress it because you think my old computer will complain.',
 'Full size attached. Caption: two years of showing up. Also attached: the cake cat, because I believe the world needs witnesses. I love you.'
 ]],
 ['Your room is ready','North Coast Guesthouse','2026-01-26',[
 'We have received your inquiry about a spring booking for two. Both ground-floor rooms have step-free access. The quieter room faces the garden.',
 'Thank you. This would be for my mother and me. She claims stairs are fine, which means I would prefer the ground floor. Is there a place to see the sea without a long walk?',
 'The sea wall is five minutes away on level pavement. We can recommend a bench out of the wind. No deposit is required until you confirm dates.',
 'A bench out of the wind is a more persuasive amenity than most hotels have managed. I am waiting on production dates. Can I get back to you next month?',
 'Of course. We cannot hold a particular room indefinitely, but spring weekdays are usually available. We hope your production goes well.',
 'I hope so too. I have promised myself a week without a microphone when it is finished. Thank you for the information. I have sent the bench details to Mom.'
 ]],
 ['Episode 9 logistics','Tess Albright','2026-02-04',[
 'The announcement says February 10. Are you certain you want that date on the feed already? We have not agreed on the final cut.',
 'I am certain about the date, not about pretending any of this is easy. We can still change the cut. We can still stop if you want to stop.',
 'I know. I do know that. I just need you to ask me again when there is not a recording light on. We are allowed to have conversations that are not material.',
 'Yes. Tonight, dinner, no recorder. I am sorry I let the production schedule become the loudest thing in the room. You are my friend first.',
 'Soup again? It is the one reliable food in this partnership. I can come after the studio. Please do not stay awake fixing the website.',
 'Soup again. Website left unfixed. There is one more thing I need to send, then the laptop closes. You can hold me to that. Thank you for still being here.'
 ]]
];
export const emails:ContentItem[]=threads.flatMap(([subject,from,date,lines],thread)=>lines.map((line,i)=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+Math.floor(i/2));const sent=i%2===1;return item(`mail_${thread}_${i}`,`${i?'Re: ':''}${subject}`,'Postbox',`From: ${sent?'Wren Castellano':from}\nTo: ${sent?from:'Wren Castellano'}\nSubject: ${subject}\n\n${line}${i>0?'\n\n—— Previous message ——\n'+lines[i-1]:''}`,sent?'Sent':thread%5===0?'Archive':'Inbox',d.toISOString().slice(0,10),0,{meta:{Device:'Bramble OS Mail',Account:'wren.castellano@'}})}));
