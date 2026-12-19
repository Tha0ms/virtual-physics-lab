// Short exam-style questions on each practical, written for this site. Each line is: question | one point for each mark.
// They are ours, not from any exam board's papers.
const TEXT = `
a1-stationary-waves
Explain how a stationary wave forms on the string.|Waves travel along the string and reflect at the fixed end|Two waves of the same frequency, travelling in opposite directions, superpose|Where they always cancel there is a node, and where they reinforce most there is an antinode
A string 0.80 m long has a mass per unit length of 0.0012 kg/m and a tension of 4.9 N. Calculate the frequency of the first harmonic.|f = (1/2L)√(T/μ)|√(4.9 ÷ 0.0012) = 64 m/s|f = 64 ÷ 1.6 = 40 Hz
Describe how to find the resonant frequency precisely.|Change the frequency slowly through resonance, from below and from above|Choose the frequency that gives the biggest amplitude at the centre
a-string-length
Why is f plotted against 1/L instead of L?|f = (1/2L)√(T/μ), so f is proportional to 1/L|The graph is then a straight line through the origin|Its gradient is ½√(T/μ)
The first harmonic is 64 Hz when the string is 50 cm long. Predict it for 80 cm at the same tension.|f × L stays constant|64 × 50 ÷ 80 = 40 Hz
Give two variables to control, and say how.|Tension: keep the same hanging mass|Mass per unit length: use the same string
a2-interference
Two slits 0.50 mm apart give fringes 1.8 mm apart on a screen 1.4 m away. Calculate the wavelength.|λ = ws ÷ D|(1.8 × 10⁻³ × 0.50 × 10⁻³) ÷ 1.4|6.4 × 10⁻⁷ m
How can you reduce the percentage uncertainty in the fringe spacing?|Measure across many fringes, such as ten, and divide|Move the screen further away, so the fringes are wider apart
State two safety precautions when using a laser.|Never look into the beam or let it reach anyone’s eyes|Keep shiny surfaces out of the way, so it isn’t reflected
a-grating
A grating has 300 lines per mm. The second order is at 22.6°. Calculate the wavelength.|d = 1 ÷ 300 000 = 3.33 × 10⁻⁶ m|λ = d sin θ ÷ n|6.4 × 10⁻⁷ m
Why measure the angle between the same orders on both sides, then halve it?|The angle measured is twice as big, so its percentage uncertainty is smaller|It cancels an error in judging where the centre is
Light of wavelength 640 nm meets a grating with d = 3.33 × 10⁻⁶ m. What is the highest order you could see?|sin θ can’t be more than 1, so n ≤ d ÷ λ|d ÷ λ = 5.2|The fifth order
a3-free-fall
A graph of h against t² has a gradient of 4.88 m/s². Find g.|h = ½gt², so the gradient is g ÷ 2|g = 2 × 4.88 = 9.76 m/s²
The electromagnet lets go slightly after the timer starts. How does this affect the result?|Every time is too long by the same amount|This is a systematic error|The value of g comes out too small
Why use a small, dense steel ball?|Air resistance is tiny compared with its weight|So its acceleration stays very close to g
a4-young-modulus
A wire is 2.00 m long with a diameter of 0.38 mm. The gradient of force against extension is 1.10 × 10⁴ N/m. Calculate the Young modulus.|A = π(0.19 × 10⁻³)² = 1.13 × 10⁻⁷ m²|E = gradient × L ÷ A|1.9 × 10¹¹ Pa
Why use a long, thin wire?|It extends more for the same load|So the percentage uncertainty in the extension is smaller
Describe how to measure the diameter well.|Use a micrometer and check it for zero error|Measure at several places, and at right angles at each place|Find the mean
a5-resistivity
A wire has a diameter of 0.20 mm. The gradient of R against L is 15.6 Ω/m. Calculate the resistivity.|A = π(0.10 × 10⁻³)² = 3.14 × 10⁻⁸ m²|ρ = gradient × A|4.9 × 10⁻⁷ Ω m
Why should the current be small, and switched off between readings?|A current heats the wire|The resistance of a metal rises with temperature, so the results would change
The line of best fit crosses the R axis above zero. Explain this, and its effect on the resistivity.|There is extra resistance at the contacts|It is the same for every length, so it’s a systematic error|The gradient isn’t affected, so neither is the resistivity
a6-emf-internal-resistance
A graph of V against I has an intercept of 1.52 V and a gradient of −0.65 Ω. State the emf and internal resistance.|emf = 1.52 V|Internal resistance = 0.65 Ω
Explain why the terminal pd falls when the current increases.|V = ε − Ir|A larger current means more pd is lost across the internal resistance
Why open the switch between readings?|So the cell doesn’t run down or warm up|Its emf or internal resistance could change if it did
a7-mass-spring
A graph of T² against m has a gradient of 1.58 s²/kg. Find the spring constant.|Gradient = 4π² ÷ k|k = 39.5 ÷ 1.58|25 N/m
Why time ten oscillations instead of one?|The error from your reaction time is spread over ten oscillations|So the percentage uncertainty in T is smaller
The graph has a small positive intercept on the T² axis. Suggest why.|The spring has mass, and part of it oscillates too|So the mass oscillating is more than the mass you hung on|The gradient, and so k, isn’t affected
a7-pendulum
A graph of T² against L has a gradient of 4.06 s²/m. Find g.|g = 4π² ÷ gradient|9.72 m/s²
Where should the fiducial marker go, and why?|At the centre of the swing|The bob moves fastest there, so it’s clearest when it passes
A student measures L to the top of the bob. How does this affect the graph and the value of g?|Every length is too short by the same amount|The line is shifted, so it doesn’t pass through the origin|The gradient stays the same, so g isn’t affected
a8-boyle
Air has a volume of 12.0 cm³ at 101 kPa. Find its volume at 180 kPa and the same temperature.|p₁V₁ = p₂V₂|V = 101 × 12.0 ÷ 180|6.7 cm³
Why wait before reading the volume after changing the pressure?|Compressing the air warms it|Boyle’s law needs a constant temperature|Waiting lets it return to room temperature
Which graph shows that the gas obeys Boyle’s law?|p against 1/V|A straight line through the origin
a8-charles
Explain how to estimate absolute zero from the results.|Plot the length of the air column against temperature in °C|Extend the straight line back to zero length|Read off the temperature, which should be near −273 °C
An air column is 8.0 cm long at 20 °C. Find its length at 80 °C and the same pressure.|Change to kelvin: 293 K and 353 K|8.0 × 353 ÷ 293|9.6 cm
Why is the uncertainty in absolute zero large?|The readings cover a small range, a long way from −273 °C|A small change in gradient makes a big change where the line meets the axis
a9-capacitor
A graph of ln V against t has a gradient of −0.0213 s⁻¹. The resistor is 47 kΩ. Find the capacitance.|Gradient = −1 ÷ RC|RC = 46.9 s|C = 46.9 ÷ 47 000 = 1.0 × 10⁻³ F
What is the time constant, and how do you read it from a graph of V against t?|The time for the pd to fall to 37% of its starting value|Read the time when V = 0.37V₀
Give two precautions when using an electrolytic capacitor.|Connect it the right way round|Keep the pd below its working voltage
a-capacitor-charging
Explain why the current falls as the capacitor charges.|The pd across the capacitor rises|So the pd across the resistor falls|I = V ÷ R for the resistor, so the current falls
A capacitor charges from a 6.0 V supply with RC = 47 s. Find the pd across it after 47 s.|V = V₀(1 − e^(−t/RC))|6.0 × 0.63|3.8 V
Why plot ln(V₀ − V) against t?|V₀ − V falls exponentially|So its natural log gives a straight line|The gradient is −1 ÷ RC
a10-force-on-wire
The balance reading changes by 1.84 g when 4.0 A flows through 5.0 cm of wire in the field. Find the flux density.|F = 1.84 × 10⁻³ × 9.81 = 0.0181 N|B = F ÷ IL|0.090 T
Explain why the balance reading changes when the current is switched on.|The magnetic field exerts a force on the wire|By Newton’s third law, the wire exerts an equal and opposite force on the magnets|The magnets are on the balance, so the reading changes
The wire is pushed upwards. What happens to the balance reading, and why?|It increases|The force on the magnets is downwards, opposite to the force on the wire
a-force-length
A graph of F against L has a gradient of 0.36 N/m with a current of 4.0 A. Find B.|Gradient = BI|B = 0.36 ÷ 4.0 = 0.090 T
Give two variables to control, and say how.|Current: adjust the supply and check the ammeter|Angle: keep the wire at right angles to the field
The wire is turned to 30° to the field. What happens to the force?|F = BIL sin θ|sin 30° = 0.5, so the force halves
a11-search-coil
The peak emf is 48 mV when the coil’s axis is along the field. Find it when the axis is at 60° to the field.|The peak emf is proportional to cos θ|48 × cos 60° = 24 mV
Why must the field come from an alternating current?|An emf is only induced while the flux linkage is changing|An alternating current makes the field change all the time
How can you measure the peak emf precisely on an oscilloscope?|Turn the time-base off, so the trace is a vertical line|Set the volts per division so the trace fills the screen|Measure peak to peak, then halve it
a-emf-frequency
Explain why the peak emf rises with frequency.|The emf equals the rate of change of flux linkage|At a higher frequency the flux changes faster|So the peak emf is proportional to the frequency
The peak emf is 30 mV at 50 Hz. Predict it at 80 Hz.|Peak emf is proportional to f, so multiply by 80 ÷ 50|48 mV
A trace measures 5.6 divisions from peak to peak at 20 mV per division. Find the peak emf.|5.6 × 20 = 112 mV from peak to peak|The peak emf is 56 mV
a12-inverse-square
The corrected count rate is 640 per minute at 10 cm. Predict it at 40 cm.|Count rate is proportional to 1/d²|Four times the distance gives 1/16 of the rate|40 per minute
The graph of 1/√C against d is straight but misses the origin. Explain why.|The source is sealed inside its holder, and detection happens inside the tube|So every distance is wrong by the same amount|A straight line still shows the inverse-square law
Give three precautions when using a gamma source.|Handle it with tongs, at arm’s length|Never point it at anyone|Use it for as short a time as possible, then put it back in its lead-lined box
e-viscosity
How can you check that the ball has reached terminal velocity?|Time it over two or more equal distances|If the times are the same, the speed is constant
A steel ball of radius 1.0 mm falls at 0.0150 m/s. It is 6540 kg/m³ denser than the liquid. Find the viscosity.|η = 2r²g(ρs − ρl) ÷ 9v|2 × (1.0 × 10⁻³)² × 9.81 × 6540 ÷ (9 × 0.0150)|0.95 Pa s
Why use a wide tube and keep the temperature constant?|The walls slow the ball, and Stokes’ law ignores them|Viscosity changes a lot with temperature
e-speed-of-sound
Moving the microphone 17.0 cm brings the traces back in phase. The frequency is 2.0 kHz. Find the speed of sound.|The wavelength is 0.170 m|v = fλ|340 m/s
How can you reduce the uncertainty in the wavelength?|Move the microphone through several wavelengths|Divide the total distance by the number of wavelengths
How could reflections affect the results, and what would you do?|Sound reflected from walls or the bench adds to the direct sound|Work away from hard surfaces, or cover them with something soft
e-momentum
A system of total mass 1.10 kg speeds up from 0.25 m/s to 0.85 m/s in 0.34 s. Find the resultant force.|Δp = 1.10 × 0.60 = 0.66 kg m/s|F = Δp ÷ Δt = 0.66 ÷ 0.34|1.9 N
Why move masses from the trolley to the hanger, instead of adding new ones?|The total mass being accelerated stays the same|Only the force changes
How do you allow for friction on the runway?|Tilt the runway slightly|Adjust it until the trolley moves at a steady speed after a gentle push
e-collisions
How do you find a ball’s velocity from the video?|Measure how far it moves between frames, using a scale in the picture|Divide by the time between those frames
How would you show that momentum is conserved in two dimensions?|Split each velocity into two parts at right angles|Add up the momentum in each direction, before and after|The totals should match, within the uncertainty
How can you tell whether the collision is elastic?|Compare the total kinetic energy before and after|If it stays the same the collision is elastic, and if it falls it is inelastic
e-thermistor
A 1.5 kΩ thermistor and a 1.0 kΩ resistor are in series across 5.0 V. Find the pd across the thermistor.|5.0 × 1.5 ÷ (1.5 + 1.0)|3.0 V
What happens to the pd across an NTC thermistor as it warms up? Explain.|Its resistance falls|So it takes a smaller share of the supply pd, and the pd across it falls
How would you use the calibration curve to find an unknown temperature?|Measure the pd with the thermistor at that temperature|Wait for a steady reading|Read across from the pd to the curve, then down to the temperature
e-latent-heat
A 48 W heater boils away 0.0212 g of water each second. Find the specific latent heat of vaporisation.|L = power ÷ mass lost each second|48 ÷ (2.12 × 10⁻⁵)|2.3 × 10⁶ J/kg
Why might the result be too high?|Some energy goes to the surroundings instead of the water|So less water boils away than it should for the energy supplied
Why wait until the water is boiling steadily before starting?|Before then, energy is still raising the temperature|Once it boils, the temperature is constant and the energy turns water into steam
e-gamma-absorption
A graph of ln C against x has a gradient of −0.058 mm⁻¹. Find the half-value thickness.|Gradient = −μ|x½ = ln 2 ÷ μ|12 mm
Why measure the background count?|Background radiation adds to every reading|Subtract it to find the count rate from the source alone
Why count for a long time with the thicker sheets?|Decay is random, and few counts get through|A bigger total count has a smaller percentage uncertainty
e-unknown-mass
A graph of T² against m has a gradient of 0.00158 s²/g and passes through the origin. An unknown mass gives T = 0.71 s. Find the mass.|T² = 0.504 s²|m = 0.504 ÷ 0.00158|About 320 g
Why should the unknown mass be within the range of the known masses?|You can then read it from inside the graph|Beyond the range, the spring might not follow the same line
Why use a graph instead of one known mass?|The line of best fit averages out random errors|It also shows up any anomalous readings
o-planck
A graph of threshold pd against 1/λ has a gradient of 1.24 × 10⁻⁶ V m. Find the Planck constant.|Gradient = hc ÷ e|h = 1.24 × 10⁻⁶ × 1.60 × 10⁻¹⁹ ÷ (3.00 × 10⁸)|6.6 × 10⁻³⁴ J s
How do you find the threshold pd of an LED?|Increase the pd slowly from zero|Record the pd when the LED only just lights, with other light blocked out
Why is there a resistor in series with the LED?|The LED’s resistance drops sharply once it conducts|The resistor limits the current, so the LED isn’t damaged
o-pressure-law
Sealed air is at 101 kPa and 20 °C. Find its pressure at 90 °C if its volume doesn’t change.|Change to kelvin: 293 K and 363 K|101 × 363 ÷ 293|125 kPa
Use the motion of particles to explain why the pressure rises with temperature.|The particles move faster on average|They hit the walls more often, and with a bigger change of momentum|So there is a bigger force on the same area
How can you make the temperature reading match the gas better?|Keep the whole flask under the water and stir|Wait for the pressure to settle before reading
a-half-life
A graph of ln C against t has a gradient of −0.0099 s⁻¹. Find the half-life.|Gradient = −λ|t½ = ln 2 ÷ λ|70 s
Why don’t the points lie exactly on a smooth curve?|Radioactive decay is random|The scatter matters more when the count rate is low
How do you correct for background radiation?|Measure the count with no source for several minutes, to find a mean rate|Subtract it from every reading
a-potential-divider
A 330 Ω and a 470 Ω resistor are in series across 6.0 V. Find the pd across the 470 Ω resistor.|6.0 × 470 ÷ (330 + 470)|3.5 V
A lamp is connected across the output and the output pd falls. Explain why.|The lamp is in parallel with the lower resistor|Their combined resistance is less than the resistor alone|So that part takes a smaller share of the pd
What is the advantage of a potential divider over a series variable resistor?|It can give any pd from zero up to the supply pd|A series variable resistor can’t bring the pd down to zero
a-oscilloscope
One wave covers 4.0 divisions with the time-base at 0.5 ms per division. Find the frequency.|T = 4.0 × 0.5 = 2.0 ms|f = 1 ÷ 0.0020|500 Hz
A trace is 6.0 divisions from peak to peak at 2 V per division. Find the rms pd.|12 V from peak to peak, so the peak is 6.0 V|rms = 6.0 ÷ √2|4.2 V
How would you measure the period with a small percentage uncertainty?|Set the time-base so a few waves fill the screen|Measure across several complete waves and divide
g-shc
A heater gives 22 000 J to a 1.0 kg block, which warms up by 24 °C. Find its specific heat capacity.|c = energy ÷ (mass × temperature change)|22 000 ÷ (1.0 × 24)|917 J/kg °C
Why is the measured value often too high?|Some energy is transferred to the surroundings|So the block warms up less than it should for the energy supplied
Give two improvements to this experiment.|Wrap the block in insulation|Put a little water or oil in the thermometer hole, so it makes good contact
g-insulation
Give three variables to keep the same.|The volume of hot water|The starting temperature|The thickness of the insulation
How do the results show which material is the best insulator?|Compare the temperature drop over the same time|The best insulator has the smallest drop
Why is a lid used?|It cuts down energy lost from the top by evaporation and convection|So differences are due to the insulation
g-resistance
The pd across 60 cm of wire is 1.8 V and the current is 0.30 A. Find its resistance.|R = V ÷ I|6.0 Ω
Describe how resistance depends on length.|It is directly proportional, shown by a straight line through the origin|Doubling the length doubles the resistance
Why switch off between readings?|The current warms the wire|Its resistance would rise as it got hotter
g-resistor-networks
Two 10 Ω resistors are connected in series, then in parallel. Give the total resistance each time.|Series: 20 Ω|Parallel: 5 Ω
Why does adding a resistor in parallel make the total resistance smaller?|There is another path for the current|The total current is bigger for the same pd|R = V ÷ I, so the total resistance is smaller
How do you measure the total resistance?|Put an ammeter in series, and a voltmeter across the whole combination|Divide the pd by the current
g-iv
Explain the shape of the graph for a filament lamp.|The filament gets hotter as the current increases|Its resistance increases|So the current rises by less for each extra volt, and the line curves
Describe the graph for a diode.|There is almost no current in the reverse direction|In the forward direction, the current rises steeply after about 0.7 V
How do you get readings for negative values of V and I?|Swap over the connections to the supply|Repeat the same range of pd
g-density
A stone with a mass of 54 g raises the water in a cylinder from 40 cm³ to 60 cm³. Find its density.|Volume = 20 cm³|Density = 54 ÷ 20|2.7 g/cm³
How do you find the volume of an irregular object with a displacement can?|Fill the can to its spout, then lower the object in gently|Measure the water that comes out, which equals the object’s volume
How should you read a measuring cylinder?|With your eye level with the surface|From the bottom of the curve (the meniscus)
g-force-extension
A spring stretches by 8.0 cm when 2.0 N is added. Find the spring constant.|Change to metres: 0.080 m|k = F ÷ e|25 N/m
How does the graph show the limit of proportionality?|The line stops being straight|After that point, force is no longer proportional to extension
How do you measure the extension accurately?|Subtract the original length from the stretched length|Read the ruler at eye level, using a pointer
g-acceleration
A resultant force of 2.0 N acts on a total mass of 0.80 kg. Find the acceleration.|a = F ÷ m|2.5 m/s²
Why move masses from the trolley to the hanger?|The hanging masses accelerate as well|So the force changes but the total mass stays the same
Describe the graph of acceleration against force.|A straight line through the origin|So acceleration is directly proportional to force
g-acceleration-mass
How does acceleration depend on mass when the force is constant?|It is inversely proportional|Doubling the mass halves the acceleration
A 500 g trolley carries 300 g and is pulled by a hanging 200 g mass with a weight of 1.96 N. Find the acceleration, ignoring friction.|Total mass = 1.0 kg|a = F ÷ m|1.96 m/s²
Why check that the balance reads zero before weighing the trolley?|Otherwise there is a zero error|Every mass would be wrong by the same amount, which is a systematic error
g-ramp
A trolley starts from rest and reaches 0.90 m/s in 1.5 s. Find its acceleration.|a = (v − u) ÷ t|0.60 m/s²
Why does a steeper ramp give a bigger acceleration?|More of the trolley’s weight acts down the slope|So the resultant force is bigger, while the mass stays the same
Why are light gates better than a stopwatch?|There is no error from reaction time|They can measure very short times
g-waves
Ten waves cover 25 cm in a ripple tank. The frequency is 8.0 Hz. Find the wave speed.|Wavelength = 0.025 m|v = fλ|0.20 m/s
How can you measure the wavelength more accurately?|Measure across as many waves as you can, then divide|Take a photo with a ruler in it, so the waves are still
How can you measure the frequency with a stopwatch?|Count the waves passing a point in 10 seconds|Divide the number by 10
g-string-waves
A 1.2 m string vibrates in three loops at 45 Hz. Find the wave speed.|Each loop is half a wavelength, so λ = 0.80 m|v = fλ|36 m/s
Give two ways to change the speed of the waves.|Change the tension, using a different hanging mass|Use a string with a different mass per metre
How do you know you have found the right frequency?|The loops are clear and stay in the same place|They are as wide as they can get
g-refraction
Describe what happens when a ray goes from air into glass at an angle.|The light slows down|It bends towards the normal
The angle of incidence is 40° and the angle of refraction is 25°. Find the refractive index.|n = sin i ÷ sin r|0.643 ÷ 0.423|1.52
What happens to a ray that enters along the normal?|It doesn’t change direction|It still slows down
g-reflection
State the law of reflection.|The angle of incidence equals the angle of reflection|Both angles are measured from the normal
Why use a narrow ray of light?|The centre of the ray is easier to mark|So the angles have a smaller uncertainty
Every angle of reflection is 2° too big. What kind of error is this, and what might cause it?|A systematic error|The mirror or protractor isn’t lined up with the drawn line
g-infrared
Which surface emits infrared best, and which worst: matt black, white or shiny silver?|Matt black is the best emitter|Shiny silver is the worst
Give two variables to keep the same, and say how.|Distance: keep the detector the same distance from each surface|Temperature: use faces of the same cube of hot water
Why does a shiny teapot stay hot for longer than a matt black one?|Shiny surfaces are poor emitters of infrared|So it transfers energy to the surroundings more slowly
g-series-parallel
The currents in two parallel branches are 0.20 A and 0.30 A. Find the current from the supply.|Branch currents add up|0.50 A
Two identical lamps are in series with a 6 V supply. Find the pd across each.|The supply pd is shared between them|3 V
One of two lamps breaks. What happens in a series circuit, and in a parallel one?|In series the circuit is broken, so both go out|In parallel the other lamp still has a complete path, so it stays on
g-waves-solid
A 1.0 m metal rod gives a note of 2540 Hz when tapped on the end. Find the speed of sound in it.|The wavelength is twice the length: 2.0 m|v = fλ|5080 m/s
Why is the rod held at its middle?|The middle doesn’t vibrate|So holding it there doesn’t stop the sound
How can you measure the frequency of the note?|Use a microphone and an app that shows the frequency|Repeat and find the mean of the highest peaks
g-water-ice
Why does the temperature stay at 0 °C while the ice melts?|The energy supplied is breaking bonds between particles|It isn’t increasing their kinetic energy, so the temperature doesn’t rise
A 50 W heater warms 0.20 kg of water by 30 °C in 510 s. Find its specific heat capacity.|Energy = 50 × 510 = 25 500 J|c = 25 500 ÷ (0.20 × 30)|4250 J/kg °C
Why stir the water before reading the thermometer?|It makes the temperature the same all the way through|So the reading represents all of the water
g-weight-mass
Find the weight of a 0.35 kg mass, using g = 9.8 N/kg.|W = mg|3.4 N
What does the gradient of weight against mass represent?|Weight ÷ mass|The gravitational field strength, about 9.8 N/kg
Why check the newton meter before using it?|It should read zero with nothing on it|If not, every reading has a zero error
g-ldr
What happens to an LDR’s resistance as the lamp moves further away? Explain.|Less light reaches it|So its resistance increases
Give two variables to control.|Other light in the room, by working in the dark|The brightness of the lamp, by keeping its pd the same
How could an LDR turn on a street light automatically?|Its resistance rises when it gets dark|This changes the pd in the circuit, which switches on the light
a-thermistor-resistance
What happens to the resistance of an NTC thermistor as it warms up? Explain.|It falls|More charge carriers are released to carry the current
Why stir the water and wait before each reading?|So the thermistor reaches the same temperature as the water|So the thermometer and the thermistor match
Why plot ln R against 1/T?|R = R₀e^(B/T), so ln R = ln R₀ + B/T|The graph is a straight line with gradient B
a-cooling-curve
Why does the water cool more slowly as time goes on?|The temperature difference between the water and the room gets smaller|So energy is transferred at a slower rate
What does a straight line of ln Δθ against t show?|Δθ falls exponentially|The rate of cooling is proportional to the temperature difference
The water starts 60 °C above room temperature, and is 30 °C above it after 12 minutes. How far above will it be after 36 minutes?|The difference halves every 12 minutes|36 minutes is three halvings|7.5 °C
`;
/** { id: [{ q, points: [one for each mark] }] } */
export const QUESTIONS = {};
for (const block of TEXT.trim().split('\n')) {
  if (!block.includes('|')) QUESTIONS[(QUESTIONS.last = block.trim())] = [];
  else { const [q, ...points] = block.split('|'); QUESTIONS[QUESTIONS.last].push({ q, points }); }
}
delete QUESTIONS.last;
