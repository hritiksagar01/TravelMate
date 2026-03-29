import React from 'react';
import { Link } from 'react-router-dom';
import { FaFacebook, FaTwitter, FaInstagram, FaLinkedin, FaPhone, FaEnvelope, FaMapMarkerAlt } from 'react-icons/fa';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-section">
          <h4>About TravelMate</h4>
          <p>Your trusted partner for seamless travel experiences. We offer the best deals on flights, hotels, and car rentals worldwide.</p>
        </div>

        <div className="footer-section">
          <h4>Services</h4>
          <ul className="footer-links">
            <li><Link to="/">Flights</Link></li>
            <li><Link to="/">Hotels</Link></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4>Contact Us</h4>
          <ul className="contact-info">
            <li>
              <FaPhone className="contact-icon" />
              <span>+91 9935483634</span>
            </li>
            <li>
              <FaEnvelope className="contact-icon" />
              <span>TravelMate03@gmail.com</span>
            </li>
            <li>
              <FaMapMarkerAlt className="contact-icon" />
              <span>Prayagraj, Uttar Pradesh, India</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container">
          <p> TravelMate. All rights reserved.</p>
          <p>Made with ❤️TravelMate Team</p>
        </div>
      </div>
    </footer>
  );
}