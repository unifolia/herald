# A Quick Note:

Consider Herald to be open source. There isn't anything proprietary or technically special here. Making music is one of the greatest joys of life, so I am happy to freely share any tool that is part of that process. And I am always open to collaborate on any projects, apps, or forks based on this. I'd love to see what you make! james@jameslewis.io

# Herald

Herald is a control station for your MIDI-equipped guitar pedals. Pick a device, nudge some sliders, fire a program change, and save the whole setup locally as a preset for next time.

At its core, the app is built around blocks: small modules that _do a thing_.
Blocks can send CC messages, which are often used to change individual parameters or settings, or PC messages, which are usually used for more 'advanced' things like saving and recalling presets.

## Use the Herald to:

- Send CC and PC messages to your favorite MIDI gear.
- Customize the label and background color of each block.
- Drag to reorder your blocks.
- Switch between tile and strip layouts for the entire grid.
- Save and load presets, which contain _ALL_ of your blocks!

## Quick Start

1. Connect a MIDI device.
2. Start Herald and choose a device from the **MIDI Device** menu.
3. Add CC or PC blocks as needed.
4. Set each block's MIDI channel and CC/program number.
5. Move CC sliders or click **Send** on a PC block.
6. Name and save the preset when the setup feels right.

### Staying in Sync

Herald keeps your device matched to what's on screen, so it sends CC values without being asked:

- Choosing a device, or plugging the chosen one back in, sends every CC block's value.
- Loading a preset sends every CC block's value.
- Adding a CC block, or changing its channel or CC number, sends that block's value.

PC messages are only ever sent when you click **Send**.

It works the other way too: CC messages coming in from any connected MIDI input move the matching sliders.

### CC Blocks

CC blocks send MIDI Control Change messages.

- **Channel** selects MIDI channels 1-16.
- **MIDI CC** selects CC numbers 0-127.
- **Value** sends values 0-127 as the slider moves.
- Blocks with the same channel and CC number control the same thing, so they always share one value.
- Click the block's title to rename it, or focus it and press Enter.
- The color swatch opens a picker for a custom background.
- Refer to your pedal or device's MIDI documentation for what CC message corresponds to what setting.

### PC Blocks

PC blocks send MIDI Program Change messages.

- **Channel** chooses MIDI channels 1-16.
- **MIDI PC** chooses PC numbers 0-127.
- **Send** fires the selected program change.
- Titles and colors work the same way as they do for CC blocks.
- Refer to your pedal or device's MIDI documentation for what PC message corresponds to what setting.

### Layouts

Use the layout button to switch between:

- **Tile**: a grid of blocks. Think cards, thumbnails, etc.
- **Strip**: a more compact row-style layout. Helpful for fitting a lot on your screen, especially at larger screen widths.

On narrow screens, the app keeps things stacked so controls stay usable. You can have up to 128 blocks in total. This is probably too many blocks. But, hey, I'm not a cop.

## Presets

Presets are saved as JSON files. A preset includes:

- Preset name.
- Timestamp.
- CC block data.
- PC block data.
- Block order.

Load saved files with **Load Preset**. The loader validates the shape of the preset file before applying it, so that you can't just load anything.

Built-in presets are scraped monthly from openMIDI, a community project driven by the good folks at Morningstar Engineering. See latest here: https://www.openmidi.com/

## Advanced

The 'Advanced' title is, admittedly, a slight misnomer. Advanced is an experimental section for the weird and the quirky. It currently comprises three modulators that change your CC block values:

- **Randomize** gives every CC a new random value, once.
- **Wave** sweeps each CC up and down around its current value, at its own speed.
- **Drift** wanders slowly, one step at a time.

Wave and Drift keep running until you switch them off, even while you're in another tab.

## Troubleshooting

**No devices appear**

Check that the MIDI device or virtual port is connected and that the browser has permission to use MIDI. Devices show up as you plug them in; if one doesn't, refresh the page. A refresh clears your blocks, so save your preset first.

Web MIDI is generally supported, but check caniuse for information on your browser: https://caniuse.com/midi

^ Notably, Safari is excluded from this. A native iOS app may be a thing in the future.

**Anything else**

Contact me at james@jameslewis.io if anything is funky, and I will try to fix it ASAP. I have done my best to keep things smooth, but stuff happens. 🤷‍♂️😗 Thanks and enjoy.
