# Humorphic Gestures

Static doctrine for judging gestures and other body signals in a prototype that a person drives with their body, voice, or camera. Read it for any critique where gesture, gaze, lean, face, or posture carries part of the interaction, and alongside `references/modalities.md` when a sensing-channel suggestion is in play.

## The premise

Large language models gave spoken language its upgrade: a person no longer learns the machine's language to ask for something. Body language has not had that upgrade yet. Most gesture vocabularies are still invented commands, from the Minority Report wall and its glove-driven successor to the pinch and three-finger swipe on a trackpad. Getting fluent at a gesture does not make it natural. Nothing in the world zooms when you pinch it.

Humorphism asks a different question: which gestures do people already make while working with a colleague, and does the teammate read and answer them the way a colleague would? Gesture design usually starts from a command and finds a gesture for it. Humorphic gesture design starts from what the gesture already means between people.

## The Gesture Map

Ask two questions of every gesture the prototype reads:

1. **Natural or unnatural?** Did people understand the gesture before any machine did? A nod and a point are learned, but from other people, long before any device. A pinch-to-zoom means nothing to someone who has never touched a screen.
2. **Regular or irregular?** Does it happen in an ordinary hour of work? A glance happens dozens of times an hour; a finger snap happens once a day, if that.

The two answers place the gesture in one of four quadrants:

| | Regular | Irregular |
|---|---|---|
| **Natural** | **Humorphic gestures** | **Easter eggs** |
| **Unnatural** | **Skeuomorphic gestures** | **Macros** |

- **Humorphic (natural + regular).** This is where the work is. Examples: look at something and ask about it, point and ask "who's this?", nod to approve and shake to decline, lean in and the thing you face grows, lean back for the bird's-eye view, grasp a thing and drop it where you want it, crumple something to throw it away, pinch and pull a thing out of a stack, hold up a finger and the teammate holds its thought.
- **Skeuomorphic (unnatural + regular).** Examples: swipe, pinch-to-zoom, scroll, two-finger slide. They borrow the feel of handling an object but are learned commands for a machine.
- **Macros (unnatural + irregular).** Examples: chorded commands, glove languages, a fighting-game combo. They give power to the initiated and are invisible to everyone else. The Minority Report wall lives here.
- **Easter eggs (natural + irregular).** Examples: snap your fingers and the desktop tidies, yawn and it bookmarks your place. They are delightful but too rare to carry a working relationship.

## How to score with the map

- **Credit humorphic gestures as removing mediation.** A natural, regular gesture that replaces a cursor, keyboard, or menu earns credit under Aware (the teammate reads the person), Orchestrates attention (the world reshapes around what the person is attending to), and Empowered human (the person works with their body, not through hardware). It earns that credit only when it beats the control it replaces (see **A modality earns credit only when it beats a click** in `modalities.md`). A held thumbs-up that does a continue button's job with the same effort is a General Craft note.
- **Count the world's answer as the teammate's answer.** When the person leans in and the card grows, that is the colleague sliding the chart across the desk. When they crumple a card and it is gone, the physical result is the response. Do not demand a spoken reply to a direct-manipulation gesture, and never call a humorphic gesture a mere "lever" or "UI control" because it acts on the interface.
- **Note skeuomorphic gestures at P2 and name the humorphic alternative.** A two-finger swipe to page is better than a cursor but still mediated. The strengthening note names the gesture a person would make with a physical object or a colleague. Never escalate a skeuomorphic gesture past P2 when the rest of the vocabulary is humorphic.
- **File macros only when they carry core work.** A macro reserved for power users is not a finding. A macro the person must learn to do the main job is.
- **Credit Easter eggs as delight, never as the relationship.** They can lift a moment but cannot carry the score.

## The response rule

Every gesture the teammate reads carries a response, and the response says what was noticed.

- **Name the signal, not the feeling.** "You squinted. Want that bigger?" names what the teammate saw. "You seem frustrated" guesses at what it can only infer. If the reading was wrong, a named signal lets the person see the miss at once and ignore the offer.
- **Value arrives in the same moment as the reading.** That is the line between attention and surveillance. A camera whose reading returns nothing visible is a one-way mirror, so treat sensing that never pays the person back as a Trustworthy finding.
- **Legible sensing earns the right to read.** A self-view, a live readout of the recognized pose, or an outline on the referent before the teammate answers are all ways of showing what was noticed. Credit them under Trustworthy.

## Reading the room

Body signals are context the teammate folds into its judgment, not only commands. The canonical case: a lead asks whether everyone is good with launching Friday, one person says "sure," and nobody else speaks. A transcript-only agent writes "Team aligned on Friday launch." Anyone watching would write something else, because the engineer squinted at the timeline, the designer shook her head, and someone rolled their eyes. A teammate that has the camera and ignores those cues acts on agreement that isn't there. Credit reading the room, and file its absence where it changes the outcome, under Aware.

## Rebuilt mouse

A system that uses a fingertip to steer a cursor and an air-pinch to click has rebuilt the mouse on a webcam. It removes the hardware but keeps the mediation. Give it no humorphic credit; name the natural gesture the action calls for instead.

## Modality coherence

In a surface the person drives with their body and voice, any control that needs precise pointing (a small undo link, a tiny close X, a thin slider) breaks the modality. The person has to switch back to the hardware the experience removed. Offer the same action in the modality already in use ("wait, undo that," a wave-off, a shake). Never credit a small click-target as reversibility in a gestural surface without noting the mismatch.

## Worked example

A one-minute pattern study of a project carousel driven by gesture and voice:

- **Humorphic:** point at a name and ask "who's this?"; crumple a card to discard it; pinch and pull a card out of the carousel; pull a card down to clear it; lean in and the card grows into detail; lean back to the bird's-eye table.
- **Skeuomorphic:** a two-finger swipe to move between cards.
- **Modality break:** a small Undo link in the toast, where "undo that" by voice would fit the surface.

A common misreading treats crumple, pinch and lean as disposal and "levers", and files a "gesture-lever awareness" anti-pattern against sensing that only drives the interface. That reading is wrong under this map: the world answering the gesture is the teammate's answer.
