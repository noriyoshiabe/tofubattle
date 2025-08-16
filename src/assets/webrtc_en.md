# Requirements for WebRTC

Depending on your network settings, P2P communication for this game may be blocked by a firewall, preventing the game from functioning properly.
To ensure a smooth gaming experience, please check your router settings and consider allowing communication on UDP ports 1024-65535.
This setting may cause a security risk. Please make sure to change the settings based on your own judgment.

## About Tofu's WebRTC support

WebRTC (Web Real-Time Communication) is a technology that enables real-time exchange of audio, video, and data between web browsers.
Communication using WebRTC first attempts P2P communication using a communication method called STUN (Session Traversal Utilities for NAT).
If P2P communication is established, data can be sent and received directly without going through a server. However, if UDP port communication is blocked in the network environment, the communication packet cannot bypass the firewall, and the P2P connection fails.  
In such cases, standard WebRTC uses the TURN (Traversal Using Relays around NAT) communication method to route communication through a relay server.
Tofu does not support TURN for the following reasons.

- TURN server requires user authentication, but Tofu does not have user registration.
- When communicating via a relay server, it is difficult to achieve latency that allows for comfortable gameplay.

Therefore, if STUN cannot be used in your network environment, you will not be able to play online games via the Internet on Tofu. I apologize for this.
However, with WebRTC, browsers on PCs and smartphones connected to the same local network can communicate via P2P within the local network even if STUN is not available.
You can connect to your home Wi-Fi and play with your family and friends in Room Mode, so I hope you enjoy Tofu in Room Mode.
