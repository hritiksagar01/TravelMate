import React from 'react';
import { FaCode, FaHeart, FaGithub, FaLinkedin, FaEnvelope } from 'react-icons/fa';

export default function About() {
  return (
    <div className="about-container fade-in">
      <div className="about-header">
        <h1>About TravelMate</h1>
        <p>Your one-stop destination for seamless travel planning</p>
      </div>

      <div className="about-content">
        <div className="about-section">
          <h2>Our Mission</h2>
          <p>
            TravelMate aims to make travel planning easier and more accessible for everyone.
            We provide a comprehensive platform for booking flights, hotels, and car rentals
            while ensuring the best deals and user experience.
          </p>
        </div>

        <div className="about-section">
          <h2>Why Choose Us?</h2>
          <div className="features-grid">
            <div className="feature-item">
              <FaCode className="feature-icon" />
              <h3>Modern Technology</h3>
              <p>Built with cutting-edge web technologies for a smooth experience</p>
            </div>
            <div className="feature-item">
              <FaHeart className="feature-icon" />
              <h3>User-First Approach</h3>
              <p>Designed with user experience and satisfaction in mind</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
