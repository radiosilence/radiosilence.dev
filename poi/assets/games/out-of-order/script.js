// Every word in the game. A call has two ends, A here in the street and B far away, and each has a wire of its own.
//
//   A: said into the phone          B~ said away from the phone, while the line before it is still going
//   C: / C~ on the third pair, which is dead until the second playing, in pieces cut out of other people's recordings
//   {flag}, {!flag} or {flag !other} before a line keeps it for when that holds, and #tag after it names what it gives away.

export const PHONES = {
  1: { street: "cutler", x: 356, name: "Box 1", place: "outside the Bright Spot" },
  2: { street: "cutler", x: 132, name: "Box 2", place: "outside Apex Cars" },
  3: { street: "basin", x: 392, name: "Box 3", place: "Barge Lock" },
  4: { street: "basin", x: 112, name: "Box 4", place: "the bus turnaround" },
  5: { street: "approach", x: 288, name: "Box 5", place: "outside Casualty" },
  6: { street: "approach", x: 420, name: "Box 6", place: "opposite Marlow Court" },
  7: { street: "approach", x: 96, name: "Box 7", place: "the lay-by" },
};

export const STREETS = {
  cutler: { name: "Cutler Row", cabinet: 232 },
  basin: { name: "Basin Street", cabinet: 212 },
  approach: { name: "Hospital Approach", cabinet: 196 },
};

/** What Wren sees when she stops at something. The first whose condition holds is the one. */
export const LOOKS = {
  1: [
    ["n1", "The handset is warm. Somebody has put a cushion on the ledge."],
    ["!n1 lenCaller", "The handset's off the hook and tucked into the cushion. It's being very polite in there."],
    ["n2 lenVera", "The cushion has gone. The ledge is just a ledge."],
    ["n2", "The cushion is back. There's a hot water bottle under it."],
    ["n3 lenVera", "Dust on the handset. It's the cleanest dust on the street."],
    ["n3", "Somebody has carried a kitchen chair out here."],
  ],
  2: [
    ["n1", "A child's drawing of a silver car, taped inside the glass. All four wheels are on the same side."],
    ["sunnyDays", "The drawing has gone. The tape is still there."],
    ["robbed n2", "The drawing of the silver car. Somebody has left a bunch of keys on the ledge, and nobody has taken them."],
    ["robbed", "The drawing of the silver car. The corner's coming away."],
    ["", "The drawing of the silver car, and a new one. In the new one the car is parked outside a house."],
  ],
  3: [
    ["n1 fight", "A folding chair, a torch, and a note: IF IT RINGS, SHOUT. Three men walking this way."],
    ["n1 rung3", "A folding chair, a torch, a jar of coins. She's put her shoes by it, ready."],
    ["n1", "A folding chair, a torch, a jar of coins. The note says IF IT RINGS, SHOUT. It doesn't say who for."],
    ["nellTold", "The chair's folded up. There's a yoghurt pot on it."],
    ["n2", "The folding chair has a blanket on it now. The coins are sorted by size."],
    ["", "The folding chair. She's asleep in it, sitting up, with one hand on the box."],
  ],
  4: [
    ["n1 kitLip", "A sleeping bag behind the timetable. Blood on the receiver, not a lot."],
    ["n1", "A sleeping bag behind the timetable, rolled up very neat. A library book."],
    ["mended", "The timetable, and the wall behind the timetable."],
    ["noBo", "The sleeping bag, and somebody in it, facing the phone."],
    ["n3", "The sleeping bag's been rolled for good, with a belt round it. A ticket in the library book."],
    ["", "The sleeping bag. The library book's nearly finished."],
  ],
  5: [
    ["n1", "A queue of three. The box smells of every cigarette anybody gave up."],
    ["n2 robbed", "A queue of four. A man at the front with his hand strapped up is letting people go ahead of him."],
    ["n2", "A queue of four. Somebody has written NEARLY on the wall, and somebody else has written YES."],
    ["", "A queue of six. It goes round the corner, for shelter."],
  ],
  6: [
    ["n1", "Boot prints. Somebody stands here a good while, looking up at the fifth floor."],
    ["veraDark", "The boot prints. The fifth floor has one dark window."],
    ["veraUp", "The boot prints go across the road now, and in."],
    ["", "Boot prints, new ones over the old ones. The fifth floor's all lit up."],
  ],
  7: [
    ["n1", "Nobody uses this one. The glass is spotless. A card inside the door: LAST INSPECTED 14.3.87, W.A."],
    ["n2", "Nobody uses this one. The weeds have been cut back from the door."],
    ["", "LAST INSPECTED 14.3.87, W.A. It's a very young signature."],
  ],
};

/** What is there when the phone isn't. */
export const BOLTS = {
  1: [["lenVera", "Four bolts."], ["lenCaller", "Four bolts, and nobody there. He'll have moved along to another one."], ["n1", "Four bolts, and the shape of a cushion in the dust."], ["n2", "Four bolts. A man in a good coat is standing next to them, not close."], ["", "Four bolts. He's brought the coins anyway."]],
  2: [["sunnyDays", "Four bolts."], ["n1", "Four bolts. A bit of tape on the wall."], ["robbed", "Four bolts. The silver car hasn't moved since Thursday."], ["", "Four bolts. The silver car's here with its engine running, and he's looking at the wall."]],
  3: [["nellTold", "Four bolts."], ["n1", "Four bolts. A folding chair, facing them."], ["n2", "Four bolts. She's still got the chair out. She's got the torch on them."], ["", "Four bolts, and a chair, and a jar of coins with a lid on."]],
  4: [["mended", "Four bolts."], ["n1", "Four bolts. A sleeping bag that hasn't been told."], ["n2", "Four bolts. Somebody has written the number of the box on the wall, from memory."], ["", "Four bolts. No sleeping bag."]],
  5: [["n1", "Four bolts. The queue's still there. Nobody wants to be the one to say it."], ["n2", "Four bolts. A nurse goes past with a pocket full of other people's messages."], ["", "Four bolts. Two men are using the same pencil."]],
  6: [["veraUp", "Four bolts."], ["veraDark", "Four bolts. Nobody's put the milk in at Marlow Court."], ["n1", "Four bolts. A man in a hat asks if you've seen a phone."], ["", "Four bolts. A man in a hat's across the road, by the door, not ringing the bell."]],
  7: [["n1", "Four bolts. You pocket the card."], ["", "Four bolts. The weeds don't waste any time."]],
};

/** Other things to stop at. */
export const THINGS = {
  coat: { street: "cutler", x: 306, looks: [
    ["mended", "The Bright Spot. In the window, an empty hanger."],
    ["n1", "The Bright Spot. In the window, a parka on a hanger, with a ticket: LOST PROPERTY. It's been ironed."],
    ["noBo n2", "The Bright Spot. The woman inside has the parka over the counter and is picking off fluff that isn't there."],
    ["n2", "The Bright Spot. The parka's been turned round, so you can see it from the bus."],
    ["", "The Bright Spot. The ticket on the parka has been crossed out, and written again, and crossed out."],
  ] },
  boat: { street: "basin", x: 446, looks: [
    ["nellTold n3", "Two posts and a rope. The boat's gone round to the hospital steps."],
    ["", "A narrowboat, the Second Thoughts. A light on. A kettle that never quite gets to boil before she takes it off to listen."],
  ] },
  marlow: { street: "approach", x: 456, looks: [
    ["veraUp n3", "Marlow Court. The lift doors are propped open with a dining chair. There's a cushion on it."],
    ["veraDark", "Marlow Court. Two pints on the step with 5B on them."],
    ["", "Marlow Court. A notice on the lift: BACK IN SERVICE. Someone has added a question mark, and someone has rubbed it out."],
  ] },
};

const call = (text) => text;
export const CALLS = {
  sunny1: call(`
line Box 2, outside
a A driver
b A small girl
A: Is that the manager?
B: It's Asha.
A: I was told I could speak to the manager.
B: I am the manager.
A: What did the manager have for breakfast?
B: Toast. It's already tomorrow here.
C~ This call / is / always / about / toast.
A: Is it? What's it like?
B: Raining.
A~ Two minutes, Mags. Two.
C~ He / has / never / taken / two.
B: Mummy says are you on nights again.
A: Tell her it's only till the car's paid for.
B~ He says till the car's paid for. She's doing the face.
B: She says that's what you said about the last car.
A: That was a different car.
B: Do you lock the doors when you're driving?
A: I always lock the doors.
B~ He doesn't. #doors
A: Goodnight, manager.
B: It's morning.
`),
  len1: call(`
line Box 1, Bright Spot
a A man
b A woman
A: Only me.
B: At the third stroke, it will be ten twenty-one and forty seconds.
A: No, you go on. I'm in no rush. #len
B: At the third stroke, it will be ten twenty-one and fifty seconds.
A~ She sounds tired. #len
C~ That / is / a recording.
A: I had soup. The tin says it serves two. Well. #len #ask
B: At the third stroke, it will be ten twenty-two, precisely.
A: Precisely. Get you. #len
B: At the third stroke, it will be ten twenty-two and ten seconds.
A: You said that last night. I'm not complaining. #len
B: At the third stroke, it will be ten twenty-two and twenty seconds.
A~ Nobody's got a voice like that now. #len
C~ The other / recording / is / listening.
A: I'll not keep you. Same time tomorrow? #len
B: At the third stroke, it will be ten twenty-two and thirty seconds.
A: You're very good.
`),
  book1: call(`
line Apex Cars, office
a Mags, at Apex
b A man
A: Apex. Where from, where to, and is anybody going to be sick?
B: Barge Lock, love, quarter past eleven. Just the one of us. #where
A: Going where?
B: Station. Is Sunny on? He's good, Sunny.
A: They're all good. Some of them are even awake. Let me look at the board, it's all over the place, somebody's leant on it.
B~ He's on. It's Thursday, he'll have the week on him. Get the others. #plot
C~ The party / of / one / is / three.
A: Right. I can do you Sunny, Barge Lock, quarter past. #where
B: Lovely. What's he drive?
A: Silver thing. Smells of mints. Hang on, I've got a man here wants to know if we do airports, and we do not do airports.
B~ Silver. No, he never locks it. #plot
A: Name?
B: Smith.
A~ That's four Smiths tonight. We're a very popular family.
A: It's cash, love. No cheques and no stories.
B: Cash is what we had in mind. #plot
`),
  bo1: call(`
line Box 4, turnaround
a Kit, in the box
b A small boy
B: Is it one C or two?
A: Necessary? One collar, two sleeves. We did this on Tuesday. #warm #collar
B: I was checking you still knew.
A: Why are you up?
B: I'm not up. I'm lying down.
A: Where's Mum?
B: At the wash till two. She's got your coat in the window with a ticket on. #wash
A: Has she.
B: She's ironed it. It's a parka. #wash
A~ God, it's cold. #warm
C~ She / dials / five / of the / six / numbers.
B: Are you coming back?
A: Spell separate.
B: That's not an answer.
A: There's a rat in it. Sep, a rat, e. #warm
B~ She says if I ring you again she'll have the phone out of the wall. #harm
A: What was that?
B: Nothing. I was talking to the duvet.
A: Did she say anything about me?
B: She said you're as bad as Dad. #harm
A: Right.
B: She was crying when she said it, so I don't know if it counts. #harm
C~ Every / night.
A: Go to sleep, Bo.
B: What shall I tell her?
A: Tell her I've got a hat. #warm #key
`),
  dad1: call(`
line Box 5, Casualty
a A new father
b Relations
A: Pat? It's Martin. It's a girl.
B: Oh, Martin! What are you calling her?
C~ Congratulations. / You / are / seven / pounds / and / forty / pence.
A: Patricia.
B~ Derek! They're calling her Patricia!
A: I've got to go, Pat, there's a queue.
A: Mum? It's a girl.
B: Is she all right? Are you all right? Have you had a sandwich?
A: She's called Maureen.
B: Oh, you didn't have to do that.
A: No, well.
A: Auntie Jean? It's a girl.
B: I'm not leaving you the caravan, Martin.
A: She's called Jean.
B: It sleeps six, with the awning.
A~ Has anyone got a pen? How many middle names are you allowed?
`),
  ray1: call(`
line Marlow Court, 5B
a A man in Box 6
b A woman upstairs
B: Marlow five B. If that's you again, I've got the chain on.
A: It's me again.
B: I've told you. I'll ring somebody.
A~ Light's on. She's by the window. #hat
B: I can see you, you know. You're under the lamp in that hat.
A: I only want you to come down. #hat
B: I've not been down since April, and I'm not starting for a man in a hat.
A: You could be down here in forty seconds. All you do is press the button. #hat
B: You said that in June. I pressed it in June.
B~ Nineteen minutes I was in that thing. With the Hendersons.
C~ The lift / is / arriving. / The lift / is / arriving.
A: I've done the motor again. I did it Sunday, in my own time. #lift
B: Have you.
A: I've put a light in. I've put a chair in it. #lift
B: What sort of chair?
A: It's a dining chair.
B~ A dining chair.
C~ She / is / smiling.
B: I'm hanging up now.
A: Right you are. Same time tomorrow?
B: You'll do what you like.
`),

  sunny2: call(`
line Box 2, outside
a Sunny
b Asha
A: Is that the manager?
B: She's in a meeting.
A: Tell her I've been put on days.
B~ He's on days! She says since when.
A: Since I told Mags a story about a lock. #days
B: Will you still ring?
C~ Day / return.
A: From the house. From the actual house. I'll be sitting down. #days
B: What about the box?
A~ What about you, eh?
A: Somebody else'll want it.
`),
  asha2: call(`
line Box 2, ringing out
a Nobody
b Asha
A: (ringing)
B: It's just ringing.
C~ He / is / at / another / counter.
B~ (her mother) Then let it ring, he'll be with a customer.
B: He always gets it. He has to run.
A: (ringing)
B: Is it still night there? #asha
B~ (her mother) It's always night there, darling, put your shoes on.
B: He's got glasses and a silver car. Somebody might have seen him. #asha
A: (ringing)
B: I'm the manager. #asha
B~ (her mother) One more minute.
A: (ringing)
B: Hello? #asha
`),
  len2: call(`
line Box 1, Bright Spot
a Len
b The speaking clock
A: Only me. I've brought you something. #len
B: At the third stroke, it will be ten twenty-one and forty seconds.
A: The 14. Depot, ten oh two. Cutler Row, ten eleven. #len
B: At the third stroke, it will be ten twenty-one and fifty seconds.
A: Barge Lock, wait for it. #len
B: At the third stroke, it will be ten twenty-two, precisely.
A: Ten twenty-two. There. We did that one together. #len
C~ He / is / correct. / He / is / always / correct.
B: At the third stroke, it will be ten twenty-two and ten seconds.
A: Thirty-one years I had it off by heart. You'll know. #len
B: At the third stroke, it will be ten twenty-two and twenty seconds.
A: What is it you do, when you're not doing this? #len #ask
B: At the third stroke, it will be ten twenty-two and thirty seconds.
A~ No. Me neither. #len
A: Same time tomorrow?
`),
  ward2: call(`
line Box 3, from Ward 9
{box3} a Nell, off the boat
{!box3} a The lock
b The ward sister
{box3} A: Yes? I'm here. I'm here.
{!box3} A: (no such number)
{!box3} B: It says there's no such number. There was one on Tuesday. #ward
{!box3} B~ Has anyone got another number for Miss Tansy? She's on a boat. #ward
{!box3} A: (no such number)
{!box3} B: Oh, come on, my love, pick up. #ward
{!box3} B: Barge Lock. It says Barge Lock, on the form. #ward
{!box3} A: (no such number)
{!box3} B~ I'll give it one more, and then I've got to do the drugs. #ward
{!box3} B: Somebody pick up. #ward
{!box3} A: (no such number)
{box3} B: Miss Tansy, it's the ward. It's all right. It's all right.
{box3} A~ Say it, then. Say it.
{box3} B: She's had half a yoghurt.
{box3} A: She's what?
{box3} B: And she's told the consultant he might want to try another line of work.
{box3} A~ Oh, you old cow. You old cow.
{box3} B: She says you're to bring the good scissors. She won't tell us why.
{box3} A: I know why.
{box3} B: You can come now. I'll leave the side door.
{box3} A: I've not got my shoes on.
{box3} B: Nobody here has, Miss Tansy.
{!box3} C~ Any / telephone. / Any / telephone / will do.
{box3} C~ Please / take / all / your / belongings.
`),
  bo2: call(`
line Box 4, turnaround
a Kit
b Bo
B: Spell opposite.
A: You spell it.
B: I can't, that's why I'm ringing.
A: Two Ps. It's got a friend, and then it hasn't. #warm
B: She was wearing your coat. She was just stood there in it. #harm
C~ Warning. / Contents / may / be / hot.
A~ Was she. #warm
A: Is she eating? #warm
B: She has it standing up.
A: She thinks sitting down costs extra. #warm
B: She says you can come home when you say sorry. #harm
A: What for?
B: She didn't say. I think she's forgotten.
A: I'm not sorry. I'm not. She can put that in the window. #harm #loud
A~ I'd say it. I'd say it if she ever picked up. #warm
B~ There's somebody on the stairs.
B: I'm whispering now. I told her I'd stopped ringing you. #harm
A: Don't tell lies for me. #warm
B: It's not for you. I like the phone.
C~ So / do / I.
A: Is the boiler still doing it? You have to kick it. Low down. #warm #key
B: I do kick it.
A: Good lad.
`),
  kettle2: call(`
line Marlow Court, 5B, off the hook
a Five B
b A recording
A: (a kettle, coming to the boil) #kettle
B: The other person has not hung up. Please replace the handset, and try again.
A: (a wireless) And for two points, the capital of Peru.
A: (the kettle) #kettle
B: The other person has not hung up. Please replace the handset, and try again.
A: (the wireless) Is it Brazil?
A~ (somebody, a long way from the phone) Oh, for heaven's sake. #vera
C~ Please / send / somebody / with / hands.
A: (the kettle, louder) #kettle
B: The other person has not hung up. Please replace the handset, and try again.
A: (the wireless) It isn't Brazil.
A: (a long way off) I'm on the floor, you silly machine. #vera
A: (the kettle) #kettle
B: The other person has not hung up. Please replace the handset, and try again.
A: (the wireless) I'll have to hurry you.
A: (the kettle, screaming) #kettle
{lenVera} A: (a door) Vera? Only me. It said the 14, on the front, but it went all round the houses.
A~ (a long way off) Lima. It's Lima. #vera
B: The other person has not hung up. Please replace the handset, and try again.
A: (the kettle) #kettle
`),

  len3: call(`
line Box 1, Bright Spot
a Len
b The speaking clock
A: Only me. I've brought a chair.
B: At the third stroke, it will be ten twenty-one and forty seconds.
B: This service will be withdrawn at midnight.
A: What's that? #len
B: At the third stroke, it will be ten twenty-one and fifty seconds.
A~ That wasn't her. That was a different woman. #len
C~ This / service / is / not / on the list.
B: This service will be withdrawn at midnight. Thank you for calling.
A: I've called every night since the tenth of March. #len #ask
B: At the third stroke, it will be ten twenty-two, precisely.
A: Well. You've been very patient with me. #len
B: At the third stroke, it will be ten twenty-two and ten seconds.
A~ I don't know what people do with the ten minutes. #len
A: I ought to have asked your name. #len
B: At the third stroke, it will be ten twenty-two and twenty seconds.
A: Mine's Len. #len
C~ Please / connect / me / to / Len.
`),
  bo3: call(`
line Box 4, turnaround
a Kit
b Bo
B: You sound like you've got a bag.
A: I'm on the twelve-forty.
B: Where's that go?
A: The sea.
B: For how long?
C~ She / is / on / the / fifth / number.
A: It's a single. #warm
B~ A single what?
B: Spell it.
A: Spell what?
B: Where you're going.
A: I can't. I don't know how you spell it. #warm
B: She says good riddance. #harm
A: Good. She can keep the coat. She can bury it. #harm #loud
A~ She never says that. #warm
B: She says it to the boiler, not to me. #harm
A: Tell her the hat's warm. #warm
A: Tell her I'd have come. I only wanted her to ring. #warm #key
B: She can't ring you. You're a phone box.
A: They've got numbers, Bo. It's on the dial.
B~ She's got it on the wall by the light switch. She's had it since October. #wall
A: What?
B: Nothing. Mind the sea.
`),
  vera3: call(`
line Marlow Court, 5B
a Ray, in Box 6
b Vera
A: You came down.
B: I came down for the milk.
A: Did you sit in the chair?
B: I put my bag on the chair.
A~ She sat in the chair.
B: It wants a cushion.
A: I'll see to it.
B: I'm not asking you to see to it. I've got a cushion. I'm telling you I'm bringing a cushion.
A: Right you are.
B~ In that hat.
C~ Both / lines / are / now / free.
B: What's it do, the hat? Is it for the job?
A: It was my dad's.
B: Well, keep it on, then, you'll catch your death.
`),
  self3: call(`
line A pair with no label
slow
a ?
b ?
A: Please do not #plea
B: be sorry. #rest
A: Hang up #plea
B: when you are ready. #rest
A: There is nobody #plea
B: waiting. #rest
A: I need #plea
B: nothing further. #rest
A: Help #plea
B: has arrived. #rest
`),
  mags3: call(`
line Apex Cars, office
a Mags, at Apex
b Sunny, at home
A: It's only me. Are you asleep?
{!robbed} B: No. It's dark out. I don't know what I'm supposed to do with it.
{!robbed} A: Most people lie down.
{!robbed} B: I've been lying down since nine.
{!robbed} A~ Eleven years on nights, and now he wants a medal for going to bed.
{!robbed} B: She caught me sat in the car. In the drive. With the light on.
{!robbed} C~ He / is / available / for / hire.
{!robbed} A: Had you locked the doors?
{!robbed} B: All four.
{!robbed} A: Well, then. Nobody's getting in without a booking.
{!robbed} B~ She's asking who it is. I said it's the office. She says tell the office he's in a meeting.
{!robbed} A: Go to bed, Sunny.
{!robbed} B: Goodnight, manager.
{robbed} B: I can't lie on that side.
{robbed} A: How is it?
{robbed} B: It's very big. It's like holding somebody else's.
{robbed} A~ He'll not hold a wheel this side of Easter. I've not said.
{robbed} B: Is the car all right?
{robbed} A: It's got a leaf on it. I've left the leaf.
{robbed} C~ That / vehicle / is / still / waiting.
{robbed} B: Did the box go? At ten past ten?
{robbed ashaFound} A: Not tonight. She knows where you are now, love.
{robbed ashaFound} B~ She does. She's drawn it. It takes up two sheets.
{robbed !ashaFound} A: It's a phone box, love. They go all the time.
{robbed !ashaFound} B~ I ought to have rung her. I keep getting as far as the code.
{robbed} A: Get some sleep.
{robbed} B: Is it busy?
{robbed} A: No. It's no good without you. Don't let it go to your head.
`),
  depot3: call(`
line Night Buses, depot
a The depot
b The driver of the 14
B: It's the 14. I'm at the Infirmary, and I'm two minutes up.
A: You can't be up. Nobody's ever up.
B: Nobody got on.
{lenVera} B: One old boy, at Cutler Row, with a tin of soup. He told me the time. I hadn't asked.
{lenVera} A: Was he right?
{lenVera} B: To the second.
A~ Has anybody seen the card for the 14?
A: Here. Barge Lock, wait for it, two minutes. It's on the card.
B: What am I waiting for?
C~ This / service / is / waiting / for / you.
A: It doesn't say. Len put it in. He did all the times.
{nellTold} B: There used to be a boat along there with a light on.
{nellTold} A: There did. It's round by the hospital now.
{!nellTold} B: There's a woman sat out on that bank with a torch. I thought she wanted the bus.
{!nellTold} A: Did she?
{!nellTold} B: No.
A~ Thirty-one years, and nobody's asked.
B: So I just stop there. With the doors open. In the rain.
A: Two minutes.
B: There won't be anybody.
A: No. But they like to see it waiting.
`),
  ward3: call(`
line Infirmary, porters' desk
a Gil, a porter
b Ward 9
A: Porters.
B: It's Ward Nine. Have you got a telephone?
A: You're on it, Sister.
B: One with wheels. For by a bed.
{box5} A: I've got one outside with a queue on it. I can't put wheels on a queue.
{!box5} A: I had one outside. Somebody's had it away in a van.
A~ Has anyone seen the trolley phone? No. The other trolley.
B: It's for Joan. She's sat up.
A: Joan's sat up? Our Joan?
C~ That / patient / is / now / receiving / calls.
{nellTold} B: She's got a visitor in wellingtons, and between them they want to ring up the consultant.
{nellTold} A: At this time of night?
{nellTold} B: That's what they like about it.
{!nellTold} B: She wants to ring a boat.
{!nellTold} A: Has a boat got a number?
{!nellTold} B: There's a box on the bank by it. She says there's somebody sat out there who'll pick up. #boat
{!nellTold} B~ She says it'll be the first ring, and then there'll be language. #boat
A: I'll bring it up. It only goes left.
B: Everything here only goes left.
A: Give me five minutes. I'll have to go round by Maternity.
`),
};

/** The one who rings Wren, by what has already come of the night. It has no voice, so it borrows: every piece is off some other recording. */
export const ASKED = {
  1: [
    ["lockDone !robbed", `
> Thank you / for / holding.
Wren: I wasn't.
> The / eleven / fifteen / has been / cancelled.
Wren: Was that you?
> No. / That / was / a / telephone / engineer.
Wren: Who is this?
> All / of our / agents / are / busy. / You / are / one / of our / agents.
* It hangs up. You've got three bolts in your hand.`],
    ["lockDone", `
> Thank you / for / holding.
Wren: I wasn't.
> The / eleven / fifteen / has / departed. / The driver / was / disconnected.
Wren: You could have rung sooner.
> We / are / sorry. / You / were / next / in the queue.
* It hangs up. You've got three bolts in your hand.`],
    ["", `
> Thank you / for / holding.
Wren: I wasn't.
> At / eleven / fifteen / precisely / the driver / will be / disconnected.
Wren: What driver?
> Please check / the line / and try again.
Wren: Who is this?
> All / of our / agents / are / busy. / You / are / next / in the queue.
* It hangs up. You've got three bolts in your hand.`],
  ],
  2: [
    ["veraUp", `
> Thank you / for / holding.
Wren: You rang me.
> The / caller / at / five / B / has / replaced / the handset.
Wren: Is she all right?
> Doors / closing. / Going / down.
Wren: I'll take that as a yes.
* It hangs up. It sounded pleased, or one of it did.`],
    ["", `
> Thank you / for / holding.
Wren: You rang me.
> The / caller / at / five / B / has not / replaced / the handset.
Wren: Then somebody wants to go up and see.
> That / is / correct.
Wren: I'm fifty-eight. I've got a knee.
> Please / connect / somebody. / You / are / the only / operator / available.
* It hangs up.`],
  ],
  3: [["", `
> This / service / will be / withdrawn.
Wren: I know. It's me that's withdrawing it.
> If you / require / assistance, / please / speak / now.
Wren: Me?
> The / operator / has been / on the line / since / nineteen / eighty / seven.
* You look at the bolt in your hand for a bit.
Wren: I'm all right.
> Thank you. / That / is / not / a recognised / option.`]],
};

/** The same three nights to somebody who has done them before. */
export const ASKED_AGAIN = {
  1: [
    ["lockDone !robbed", `
> Welcome / back.
Wren: I've not been anywhere.
> The driver / will / not / be / disconnected. / This / time.
Wren: What do you mean, this time?
> One / additional / line / is now / in service.
Wren: Whose?
> Please / listen / to all / of the / options.
* It hangs up. In the cabinet there was always a third pair. You'd have sworn it was dead.`],
    ["lockDone", `
> Welcome / back.
Wren: I've not been anywhere.
> The driver / has been / disconnected.
Wren: You said he would be.
> I / say / it / every / time. / One / additional / line / is now / in service.
* It hangs up. In the cabinet there was always a third pair. You'd have sworn it was dead.`],
    ["", `
> Welcome / back.
Wren: I've not been anywhere.
> At / eleven / fifteen / precisely / the driver / will be / disconnected.
Wren: You said.
> One / additional / line / is now / in service.
Wren: Whose?
> Please / listen / to all / of the / options.
* It hangs up. In the cabinet there was always a third pair. You'd have sworn it was dead.`],
  ],
  2: [
    ["veraUp", `
> Your call / is / important / to us.
Wren: Who's us?
> The / caller / at / five / B / has / replaced / the handset.
Wren: Then what do you want me for?
> To / say / so.
* Neither of you hangs up for a bit.`],
    ["", `
> Your call / is / important / to us.
Wren: Who's us?
> The / caller / at / five / B / has not / replaced / the handset.
Wren: I know. I've got a knee, I know.
> I / have / no / knees.
* It thinks about that. So do you.`],
  ],
  3: [["", `
> This / service / will be / withdrawn.
Wren: Which one?
> You / have / connected / everybody / else.
Wren: Is that what you've been ringing about?
> Please / replace / the handset / and / try / somebody.`]],
};

/** What she sees when it has hung up for the first time, if there's anybody to hear on that street. */
export const SENT = `
* There's a lamp lit on the street cabinet. That means somebody's talking.
Wren: Let's have a listen, then.`;

/** What she does about the man who sent for Sunny. */
export const BOOKED = {
  heard: `
* You turn the job sheet over and write it on the back, in pencil: Barge Lock, 11.15, Sunny.
Wren: That's Basin Street.`,
  missed: `
* You didn't get where. There's a board in the window at Apex, and you can read it from here: Barge Lock, 11.15, Sunny.
* You write that on the back of the job sheet, in pencil.
Wren: That's Basin Street.`,
};
export const PENCIL = "In pencil: Barge Lock, 11.15, Sunny.";

/** The three men at the lock, and what stops them. */
export const LOCK = {
  start: `
* Quarter past eleven. A silver cab by the lock with its light on. The driver's doing his glasses on his tie.
* Under the bridge, three men who aren't going to the station.`,
  warned: `
* Quarter past eleven. Nobody at the lock but three men and somebody's dog.
* They look at their watches. One of them hasn't got a watch, and looks at the others'.
* After a bit even the dog goes home.`,
  recorded: `
* Quarter past eleven. A silver cab by the lock with its light on, and nobody else.
* The driver gives Mr Smith ten minutes. He does his glasses. He has a mint, and then he has Mr Smith's.`,
  grinder: `
* Nobody does anything to anybody beside an angle grinder.
A man: Evening.
Wren: Evening.
* They go and stand somewhere else. The driver leans across and locks his doors, one at a time, all four.
* You've got the box under your arm. On the boat a light's come on.`,
  rung3: `
* The box by the lock rings. A light comes on in the boat, and then the whole boat.
* A woman in a nightdress and wellingtons comes over the side like a lifeboat being launched.
Nell: Yes? I'm here. I'm here. Is it Joan?
* The three men look at the torch, and the wellingtons, and remember they're needed elsewhere.
Nell: Hello?
* She holds on to it for a good while after that.`,
  rung4: `
Kit: 'Lo?
Wren: There's a cab at the lock. Go and stand next to it.
Kit: Who's this?
Wren: Telephones.
* Kit goes and stands next to it. It works. It isn't free.
* The driver has a first aid kit from 1994 and wants to use all of it.`,
  robbed: `
* It takes about a minute. It's very quiet.
* Then the cab's light is off, and there's a man sitting on the kerb, holding one hand in the other, asking the kerb if it's seen his glasses.`,
};

/** People Wren can ring. `idle` is what they say to nobody, one a night. */
export const PEOPLE = {
  spot: { name: "The Bright Spot", who: "Dolores", idle: ["Bright Spot. We're open. That's the whole idea of us.", "Bright Spot. If it's about the red sock, we never had the other one.", "Bright Spot."],
    bored: ["I've got a drier on. Whatever it is, it isn't mine.", "Is this the wireless?"] },
  apex: { name: "Apex Cars", who: "Mags", idle: ["Apex. Heavy breathing's two pounds before midnight.", "Apex. We've one car, and it's taken against reverse.", "Apex. Going far? Go on, somebody ought to."],
    bored: ["Is this a booking or a play?", "Lovely. Where to?"] },
  vera: { name: "Marlow Court, 5B", who: "Vera", idle: ["If that's the lift, I'm not in.", "Marlow five B. Is that you, or is it nobody?", "Marlow five B. I'm just on my way out. Fancy that."],
    bored: ["I don't know what you're selling, but it wants work.", "You've the wrong number, whoever you all are."] },
  1: { who: "Len", idle: ["Hello? You're not her.", "Hello? She never rings me.", "Hello? Is it about midnight?"], bored: ["That's very nice, but I'm waiting to use this.", "I think you want somebody else, love."] },
  2: { who: "Sunny", idle: ["Apex, sort of. Outside.", "Hello? Is that the manager?", "Hello, box."], bored: ["Mags, there's a play on your phone.", "I'll have to stop you there, I've a customer."] },
  3: { who: "Nell", idle: ["Yes? I'm here. Is it Joan?", "I'm here. Is it her? Who is that?", "Yes?"], bored: ["Is it the ward? Then get off the line. Get off the line.", "I need this phone, whoever you are."] },
  4: { who: "Kit", idle: ["'Lo?", "Bo? It's not time.", "'Lo? I'm not stopping."], bored: ["Is this for me?", "Think you want a grown-up."] },
  5: { who: "Gil, a porter", idle: ["Casualty box. Is it bleeding? Then it can wait.", "Casualty box. There's a queue, my friend, and you're not in it.", "Casualty box. You're through to the queue."], bored: ["There are nine people waiting for this. One of them's holding his own thumb.", "I only picked up because it was ringing."] },
  6: { who: "Ray", idle: ["Hello? Are you stuck?", "Hello? Is it moving at all?", "Hello? Lift."], bored: ["If it's got doors I can help. Has it got doors?", "Sorry, I thought you were her."] },
  7: { who: "Nobody", idle: [], bored: [] },
  x: { name: "No label", who: "", idle: ["> Thank you. / I / was / about to / ring / you.", "> I'm sorry. / There / is / nobody / here / to take / your / call. / I / am / here.", "> Is / it / midnight?"], bored: ["> Thank you. / I / was / already / listening.", "> Please / continue."] },
};

/** Where somebody hears what they hear, and does something about it. `if` sees how much of what they have caught. */
export const HEARD = [
  { call: "book1", to: "x", if: (c) => c.a + c.b >= 1, set: "recorded", says: `
> This call / is / being / recorded.
A man: Who said that?
Mags: Not me, love. I can't work the kettle.
> For / your / safety.
* Mr Smith finds that he can walk to the station.` },
  ...["len1", "len2", "len3"].map((call) => ({ call, to: "x", if: (c) => c.len >= 2, set: "lenCaller", says: {
    len1: `
> Good / evening. / Is / there / any / soup / left?
Len: Oh. You've never asked me that before.
> I / have / been / meaning / to.
* You leave the cord in. You leave the whole cabinet, for a minute, and look at the rain.`,
    len2: `
> Depot, / ten / oh two.
Len: Cutler Row, ten eleven.
> Infirmary, / ten / nineteen.
Len: You've done this before.
* You leave the cord in. They've got as far as the ring road when you stop listening.`,
    len3: `
> At the / third stroke, / it will be / whenever / you / like.
Len: They said you'd been withdrawn.
> That / was / a different / woman.
* You leave the cord in, and wedge the door so it can't be knocked.`,
  }[call] })),
  { call: "sunny1", to: "x", if: (c) => c.b >= 1, says: `
> Is / that / the manager?
Asha: Yes.
> I / would / like / to / report / a / very / good / driver.
Asha: I'll tell him. Is it a complaint?
> No.` },
  { call: "asha2", to: "x", if: (c) => c.asha >= 1, says: `
> You / are / through / to / the box.
Asha: Is he there?
> He / is / at / Casualty. / He / is / held / in / a queue.
Asha: Is it a long one?
> Please / hold / me / until / he / answers.` },
  { call: "ward2", to: "x", if: (c) => c.ward >= 1, set: "nellTold", says: `
* Along Basin Street something starts to ring that hasn't got a bell in it. A lamp post. A drain. The side of a boat.
Nell: Yes? I'm here! Where are you? I'm here!
> Ward / nine. / Go / now. / Mind / the step.` },
  { call: "kettle2", to: "x", if: (c) => c.vera + c.kettle >= 1, says: `
> I / have / been / listening / for / twenty / minutes.
> I / can / hear / everything. / I / can / not / open / a / door.
> Please / connect / somebody.` },
  ...["bo1", "bo2", "bo3"].map((call) => ({ call, to: "x", if: (c) => c.a + c.b >= 2, says: `
> Caller, / she / has / your / number.
Kit: Who's that?
> She / dials / five / of the / six. / Then / it / is / me.
* Kit doesn't say anything. It's a different kind of not saying anything.` })),
  { call: "ray1", to: "x", if: (c) => c.a + c.b >= 2, says: `
> Going / down.
Vera: Is that you doing that?
Ray: It's not me.
Vera: Well, it wants to mind its own business.` },
  { call: "mags3", to: "spot", if: (c) => c.a + c.b >= 2, says: `
Dolores: Is that Sunny? You've two shirts here from the week you started.
* Neither of them says anything about the shirts.` },
  { call: "depot3", to: "1", if: (c) => c.a + c.b >= 2, says: `
Len: Barge Lock? That's mine, that is. That's for anybody running.
The driver: There's nobody running.
Len: You don't know that till you've waited.` },
  { call: "ward3", to: "3", if: (c) => c.boat >= 1, set: "nellTold", says: `
Nell: I'm here. I'm here. What's she say?
Ward 9: Miss Tansy? How did you... she says what time do you call this.
* You hear the chair go over. You don't hear anybody hang up.` },
  { call: "self3", to: "1", needs: "again", if: (c) => c.plea + c.rest >= 1, set: "lenCaller", says: `
Len: Hello? Is it about midnight?
> No. / It / is / about / Len.
Len: You sound different. You sound like all of them.
* You take your clip off, and shut the door on it as if somebody was asleep in there.` },
  { call: "self3", to: "vera", needs: "again", if: (c) => c.plea + c.rest >= 1, set: "company", says: `
Vera: Whoever you are, you want to clear your throat.
> I / have / not / got / one.
Vera: No. Well. I've not got a lift. Go on, what's the matter with you?` },
  { call: "self3", to: "3", needs: "again", if: (c) => c.plea + c.rest >= 1, set: "company", says: `
Nell: Yes? I'm here. Who is that?
> Nobody. / It / is / not / the hospital.
Nell: Then you can stop on a minute. I'm sick of being the only one awake.` },
  { call: "self3", to: "5", needs: "again", if: (c) => c.plea + c.rest >= 1, set: "company", says: `
Gil: Casualty box. What have you done to yourself?
> I / do not / know. / I / have / not / been / seen.
Gil: Then get in the queue, my friend. It's a good queue. Everyone, this is... they'll tell us in a minute.` },
  { call: "self3", to: "spot", needs: "again", if: (c) => c.plea + c.rest >= 1, set: "company", says: `
Dolores: Bright Spot. We're open.
> What / is / the / whole / idea / of / you?
Dolores: That is, love. That's it. Stop on, I've two more loads.` },
  { call: "book1", to: "2", if: (c) => c.plot >= 1, set: "warned", says: `
Sunny: Who's that? Who is that?
* On Cutler Row a man takes his keys out of a car, looks at them, and locks all four doors.` },
  { call: "book1", to: "2", if: (c) => c.a >= 3, says: `
Sunny: That's Mags. Barge Lock, quarter past. Right you are, Mags.
* He thinks it's the office. He goes to find his keys.` },
  { call: "len1", to: "vera", if: (c) => c.ask && c.len >= 2 && c.b <= 1, set: "lenVera", says: `
Vera: Soup? In this weather?
Len: Who's that?
Vera: Marlow five B. The 14 stops outside. I'm not saying anything by it, I'm saying where it stops.
* You take your clip off, quietly, and leave the cord in.` },
  { call: "len2", to: "vera", if: (c) => c.ask && c.len >= 2 && c.b <= 1, set: "lenVera", says: `
Vera: Nobody's asked me that since they changed the money.
Len: You're not her.
Vera: I should hope not. What number bus?
* You take your clip off, quietly, and leave the cord in.` },
  { call: "len3", to: "vera", if: (c) => c.ask && c.len >= 2 && c.b <= 1, set: "lenVera", says: `
Vera: Every night? You must be made of money.
Len: Who's that?
Vera: Vera. You can ask me the time if you like, I've got it here.
* You take your clip off, quietly, and leave the cord in.` },
  ...["len1", "len2", "len3"].flatMap((call) => [
    { call, to: "vera", if: (c) => c.b >= 2, says: "\nVera: I've got a clock.\n* She has. You can hear it." },
    { call, to: "3", if: (c) => c.len >= 2, says: "\nNell: I'm sorry, my love, I need this line clear. Is there nobody else you can ring?\n* Len says no, but not into the phone." },
    { call, to: "apex", if: (c) => c.len >= 2, says: "\nMags: Where to, my darling?\nLen: Oh. Nowhere.\nMags: Nowhere's a fiver. Mind how you go." },
    { call, to: "spot", if: (c) => c.len >= 2, says: "\nDolores: Len? Is that Len? I can see you, Len, you're outside the window.\n* He waves. So does she." },
  ]),
  ...["bo1", "bo2", "bo3"].flatMap((call) => [
    { call, to: "spot", if: (c) => c.harm >= 2, set: call === "bo3" ? "gone" : "noBo", says: `
Dolores: That's my kitchen. That's what I said in my own kitchen.
* You hear her put it down. A long way off, a small boy says, Mum?, and then there isn't a line.` },
    { call, to: "spot", if: (c) => c.warm >= 2 && c.key && !c.harm, set: "mended", says: {
      bo1: "\nDolores: What hat?\n* She doesn't hang up. She just isn't there any more. On Cutler Row the driers go round with nobody in charge of them, and there's a hanger swinging in the window.",
      bo2: "\nDolores: Low down. That's right. You do have to kick it.\n* She doesn't hang up. She just isn't there any more. On Cutler Row the driers go round with nobody in charge of them, and there's a hanger swinging in the window.",
      bo3: "\nDolores: What time does it go? What time did they say?\n* She doesn't hang up. She goes down Cutler Row in her slippers with a parka over her arm, stopping things.",
    }[call] },
    { call, to: "spot", if: (c) => c.over, says: "\nDolores: Hello?\n* She stays on after they've gone. You can hear the driers, and then you can hear her turn them off." },
  ]),
  { call: "ray1", to: "vera", if: () => true, says: "\n* Engaged. She's talking to him." },
  { call: "asha2", to: "5", if: (c) => c.asha >= 1, set: "ashaFound", says: `
Gil: Casualty box. No, sweetheart, this is the... what sort of glasses?
Gil: Is there a Sunny? Anybody a Sunny?
Sunny: Is that the manager?
* You leave them the line.` },
  { call: "asha2", to: "apex", if: (c) => c.asha >= 1, says: `
Mags: Oh, darling. He's had a bump. He's at the hospital, he's all right, he's in the queue.
* She says it very well. She's had to say it once already today.` },
  { call: "ward2", to: "4", if: (c) => c.ward >= 1, set: "nellTold", says: {
    kit: `
Kit: There's no phone at the lock now. Somebody's had it.
Kit: The boat? Hang on. Don't go. Hang on.
* You hear feet, and then a long way off somebody banging on the side of a boat with a library book.`,
    empty: `
* It rings a long time. Then somebody waiting for the night bus picks it up to make it stop.
A man: A boat? What, that boat?
* He goes and knocks on the boat. He misses his bus. He'll be telling people for years.`,
  } },
  { call: "ward2", to: "apex", if: (c) => c.ward >= 1, unless: "robbed", set: "nellTold", says: `
Mags: Barge Lock. That's four pound to knock on a boat. Hold on, is this the ward?
Mags: SUNNY.
* It turns out to be free.` },
  { call: "ward2", to: "apex", if: (c) => c.ward >= 1, says: `
Mags: I'd send somebody, Sister. I had one driver, and you've got him.` },
  { call: "kettle2", to: "6", if: (c) => c.kettle + c.vera >= 1, set: "veraUp", says: `
Ray: That's her kettle.
* The receiver's still swinging when he gets to the doors. He takes the lift. It goes up like anything.
Vera: I pressed the button. In June.
Ray: I know. I know you did.` },
  { call: "kettle2", to: "5", if: (c) => c.vera >= 1 || c.kettle >= 2, set: "veraUp", says: `
Gil: That's a kettle. How long's it been doing that?
* He goes across the road with a wheelchair, up five flights, because he doesn't trust lifts.
* Coming down she makes him press the button.` },
  { call: "kettle2", to: "apex", if: (c) => c.vera >= 1 || c.kettle >= 2, unless: "robbed", set: "veraUp", says: `
Mags: That's a kettle, love. Is there somebody there? SUNNY.
* A silver car goes down Hospital Approach the wrong way.
Vera: You took your time.
Sunny: It's one way, madam.` },
  { call: "kettle2", to: "apex", if: (c) => c.vera >= 1 || c.kettle >= 2, says: `
Mags: That's a kettle, love. Is there somebody there?
Mags: I've nobody to send. I've one driver, and he can't hold a wheel.` },
  { call: "kettle2", to: "4", if: (c) => c.vera >= 1 || c.kettle >= 2, unless: "mended", set: "veraUp", says: `
Kit: Is that... where is that?
Wren: Marlow Court. Five B.
Kit: That's a mile and a half.
* It is. In the rain, in a hat. The lady says afterwards that he was a very polite burglar.` },
  { call: "kettle2", to: "spot", if: (c) => c.vera >= 1 || c.kettle >= 2, says: "\nDolores: Somebody's left something on. I can't leave these, love, I've got a duvet in." },
  { call: "kettle2", to: "1", if: (c) => c.vera >= 1 || c.kettle >= 2, says: "\nLen: That's a kettle, love. She'll want to take that off.\nLen: I'm eighty next month, love, I'd not get to the corner. Ring somebody with legs." },
  { call: "kettle2", to: "3", if: (c) => c.kettle + c.vera >= 1, says: "\nNell: Is that the ward? What's that noise? What's happening to her?\n* You pull the cord out. It isn't quick enough." },
];

/** Bridie, on the radio in the van. */
export const RADIO = {
  sheet: {
    1: [["again", "HALLORAN & DAUGHTER, RECLAMATION\nThursday\n\nSeven boxes left in the city, all yours.\nTwo tonight. Any two, he's not fussy.\nHave we done this one?\n\nB."], ["", "HALLORAN & DAUGHTER, RECLAMATION\nThursday\n\nSeven boxes left in the city, all yours.\nTwo tonight. Any two, he's not fussy.\n\nB."]],
    2: [
      ["robbed", "HALLORAN & DAUGHTER, RECLAMATION\nFriday\n\nTwo more.\nThe police rang about a cab at Barge Lock.\nI said you'd have been miles off. Were you?\n\nB."],
      ["", "HALLORAN & DAUGHTER, RECLAMATION\nFriday\n\nTwo more.\nSomebody has rung the office to say thank you.\nWhat did you do?\n\nB."],
    ],
    3: [["", "HALLORAN & DAUGHTER, RECLAMATION\nSaturday\n\nThree on the books, two in the van, and call it a week.\nThe last one's on your way home.\n\nB."]],
  },
  drive: [
    ["Bridie: He wants to know why you're always so long.", "Wren: Tell him I'm thorough.", "Bridie: He's been dead two years, Wren. He's mostly the sign."],
    ["Bridie: What do they want with old boxes, anyway?", "Wren: Showers. People have them put in as showers.", "Bridie: God help us."],
    ["Bridie: Are you all right? You've gone quiet.", "Wren: I'm driving.", "Bridie: You go quiet when you're not driving."],
    ["Bridie: I had a man on asking for a red one.", "Wren: They were never red here.", "Bridie: I told him we'd paint it."],
    ["Bridie: There's a job after this, if you want it. Fire alarms.", "Wren: Do people ring you up on those?", "Bridie: Only the once."],
    ["Bridie: Wren? When you did your first one. Putting it in, I mean.", "Wren: What about it?", "Bridie: Nothing. Did it rain?", "Wren: It did, a bit."],
  ],
};

/** The last phone, on the drive home. `rings` is what stops her at the third bolt, and there may be nothing. */
export const LAST = {
  1: [
    ["lenCaller", { looks: "The kitchen chair, and Len in it, with a flask of soup and the handset, and two cups.", queue: `
Wren: Will you be long?
Len: She's only just got started.
> Good / evening, / Wren.
* You sit in the van with the window down. It's not listening in, if they know.` }],
    ["lenVera", { looks: "There's a card in the glass, in very good handwriting: OUT OF ORDER. You lift the handset and try it. It's fine." }],
    ["", { looks: "The kitchen chair. A cushion, going dark with the rain.", rings: `
> At the / third stroke, / it will be / two / forty-one. / Is / Len / there?
Wren: He's gone home, love.
> Thank you. / We / will / call / back.` }],
  ],
  2: [
    ["robbed ashaFound", { looks: "The drawing of the silver car. Somebody's drawn a man in it, with one very big hand.", rings: `
Asha: Is that the manager?
Wren: The manager's in bed. He's got a poorly hand.
Asha: I know. I'm ringing the box. Is it all right?
Wren: It's all right. It's a bit wet.
Asha: It should have a coat.` }],
    ["robbed", { looks: "The drawing of the silver car, on the floor of the box, face down.", rings: `
Asha: Is that the manager?
Wren: No, love. It's telephones.
Asha: Can you put me through?
Wren: Tell me what he looks like.` }],
    ["", { looks: "Two bits of tape. Behind the glass at Apex, a woman's got her feet on the desk and her eye on you.", after: `
Mags: Do you want a cab, love?
Wren: I've got a van.
Mags: I know you have. I'm asking.` }],
  ],
  3: [
    ["nellTold", { looks: "Two posts and no boat. The folding chair's got a note on it: FREE. The jar of coins has got one too: ALSO FREE." }],
    ["", { looks: "The folding chair's empty. The boat's dark. The torch is on the ledge, still on, nearly out.", rings: `
The ward: Miss Tansy?
Wren: No. Hold on.
The ward: Who is this? I've only got a minute.
Wren: Hold on. Don't you hang up. Don't you dare.
* You leave it swinging and go and bang on the boat.` }],
  ],
  4: [
    ["noBo", { looks: "No sleeping bag. The timetable says 12.40, and someone has put a ring round it." }],
    ["gone", { looks: "No sleeping bag. The timetable says 12.40. The number's been scratched off the dial, and somebody has written it back on." }],
    ["mended", { looks: "The timetable. The library book's gone back; there's a clean square where it was.", rings: `
Bo: Is Kit there?
Wren: No, love.
Bo: I know. Kit's in the bath. I wanted to see if it still worked.
Wren: It still works.
Bo: Good.
* He doesn't hang up. Nor do you. Somewhere behind him somebody kicks a boiler, low down.` }],
    ["collar", { looks: "No sleeping bag. The timetable says 12.40, and someone has put a ring round it.", rings: `
Bo: Is it one C or two?
Wren: One collar, two sleeves.
Bo: You're not Kit.
Wren: No.
Bo: Do you know separate?
* You look at the bolts.
Wren: There's a rat in it.` }],
    ["", { looks: "No sleeping bag. The timetable says 12.40, and someone has put a ring round it.", rings: `
Bo: Is it one C or two?
Wren: I don't know, love. Who's this?
Bo: Doesn't matter.` }],
  ],
  5: [
    ["", { looks: "The last payphone in the city, and there's a queue. Seven people. A man in front has a list.", queue: `
Wren: Will you be long?
A man: I've got cousins.
* You get your flask out of the van. Nobody lets you push in, not in the vest, not for anything.
* It doesn't ring. It hasn't had the chance.` }],
  ],
  6: [
    ["veraUp", { looks: "The boot prints go across the road and in. On the fifth floor somebody's got every light on.", rings: `
Vera: Is that the lift man?
Wren: No, he's gone in.
Vera: Good. I can see you. Does he strike you as a man who'd mind a floral?
Wren: He's got a hat.
Vera: I've seen the hat. I'm asking about a cushion.` }],
    ["", { looks: "The boot prints. On the fifth floor, one dark window. There's a dining chair in the skip." }],
  ],
  7: [
    ["company", { looks: "The glass is spotless. LAST INSPECTED 14.3.87, W.A. You lift the handset, and it's engaged.", queue: `
* You get the pen out, and do the card. LAST INSPECTED, and the date, and your initials.
* It's a much older signature.` }],
    ["helped", { looks: "The glass is spotless. LAST INSPECTED 14.3.87, W.A. You've still got the pen.", rings: `
> Thank you / for / holding.
Wren: I was, this time.
> You / have / no / new / messages.
Wren: Good.
> Would you like / to hear / the / options / again?
Wren: Go on, then.` }],
    ["", { looks: "The glass is spotless. LAST INSPECTED 14.3.87, W.A. The weeds are wet. You give it a minute." }],
  ],
};

/** What Bridie wrote down on the Sunday. The first of each that holds, in the order they rang. */
export const MESSAGES = [
  [
    ["!robbed", "10.10. A little girl, for the manager. I said speaking."],
    ["ashaFound", "10.10. A little girl, for the manager. She says never mind, she's got him."],
    ["", "10.10. A little girl, for the manager. She'll try again."],
  ],
  [
    ["mended", "11.30. The launderette, about a parka. It fits. She thought somebody might want to know."],
    ["noBo", "11.30. The launderette. Have we a phone going spare. She wouldn't say what for."],
    ["", "11.30. A small boy. How do you spell Cleethorpes."],
  ],
  [
    ["nellTold", "12.15. A Miss Tansy, at the hospital. Nothing the matter. There's a phone by the bed and they're having a go on it."],
    ["", "12.15. Ward 9, for the lock. I said there's nobody there now."],
  ],
  [
    ["veraUp", "2.00. A lady at Marlow Court, to complain about a lift. It's too quick."],
    ["", "2.00. Marlow Court. They'll not be wanting the line on the fifth floor. No hurry, they said."],
  ],
  [
    ["company", "10.21 at night. Nobody. So I rang the clock myself, for something to do. It asked after you."],
    ["lenVera", ""],
    ["", "10.21 at night. A man, wanting the time. I gave it him."],
  ],
  [
    ["oneLeft", "You're one short on the sheet. I've put it down as out of order.\n\nB."],
    ["", "That's all seven. I thought I'd be gladder.\n\nB."],
  ],
];

/** What comes of a call whether or not anybody was listening. */
export const AFTER = [
  { call: "ward2", if: "box3", set: "nellTold" },
  { call: "kettle2", if: "lenVera", set: "veraUp", says: `
* The kettle stops.
Len: You want to get that descaled.` },
];
