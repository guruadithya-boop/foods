/**
 * EmailJS Service for Food Expiry Notifications
 * Configured and ready to use!
 */

class EmailService {
    constructor() {
        // ✅ YOUR ACTUAL EmailJS CREDENTIALS
        this.serviceID = 'service_51ph3kn';           // ✅ Your Service ID
        this.templateID = 'template_8i06hlg';         // ✅ Your Template ID  
        this.publicKey = 'e458uH5kXfeBlzbv9';         // ✅ Your Public Key
        
        // Initialize EmailJS
        if (typeof emailjs !== 'undefined') {
            emailjs.init(this.publicKey);
            console.log('✅ EmailJS initialized successfully!');
            console.log('📧 Service:', this.serviceID);
            console.log('📄 Template:', this.templateID);
        } else {
            console.error('❌ EmailJS library not loaded!');
        }
    }

    /**
     * Send expiry notification email
     */
    async sendExpiryAlert(foodItem, userEmail, type = 'expiring', stats = {}) {
        if (!this.isConfigured()) {
            console.warn('⚠️ EmailJS not fully configured');
            return { success: false, error: 'Email service not configured' };
        }

        try {
            // Calculate days left
            const daysLeft = this.getDaysLeft(foodItem.expiryDate);
            const isExpired = type === 'expired' || daysLeft < 0;

            // Prepare email data matching your template
            const templateParams = {
                to_email: userEmail,
                to_name: 'User',
                
                // Food details
                food_name: foodItem.name,
                category: foodItem.category || 'Uncategorized',
                expiry_date: this.formatDate(foodItem.expiryDate),
                purchase_date: this.formatDate(foodItem.purchaseDate),
                quantity: foodItem.quantity || 'N/A',
                location: foodItem.location || 'Unknown',
                notes: foodItem.notes || 'No additional notes',
                
                // Alert type and styling
                alert_type: isExpired ? 'ITEM EXPIRED' : 'EXPIRING SOON',
                alert_class: isExpired ? 'alert-expired' : 'alert-expiring',
                alert_icon: isExpired ? '❌' : '⚠️',
                badge_class: isExpired ? 'badge-expired' : 'badge-expiring',
                
                // Days message
                days_message: this.getDaysMessage(daysLeft),
                
                // Action items
                action_title: isExpired ? '⚠️ Disposal Required' : '🔔 Action Needed',
                action_message: isExpired
                    ? 'Please safely dispose of this expired item to maintain food safety.'
                    : `Use this item within the next ${Math.abs(daysLeft)} day${Math.abs(daysLeft) !== 1 ? 's' : ''} to prevent waste.`,
                
                // Summary stats
                fresh_count: stats.fresh || 0,
                expiring_count: stats.expiring || 0,
                expired_count: stats.expired || 0
            };

            console.log('📧 Sending email to:', userEmail);
            console.log('📊 Email data:', templateParams);

            const response = await emailjs.send(
                this.serviceID,
                this.templateID,
                templateParams
            );

            console.log('✅ Email sent successfully!', response);
            return { success: true, response };

        } catch (error) {
            console.error('❌ Email sending failed:', error);
            return { success: false, error: error.text || error.message };
        }
    }

    /**
     * Send daily digest email with all expiring items
     */
    async sendDailyDigest(foodItems, userEmail) {
        const expired = foodItems.filter(item => this.getDaysLeft(item.expiryDate) < 0);
        const expiring = foodItems.filter(item => {
            const days = this.getDaysLeft(item.expiryDate);
            return days >= 0 && days <= 3;
        });
        const fresh = foodItems.filter(item => this.getDaysLeft(item.expiryDate) > 3);

        if (expired.length === 0 && expiring.length === 0) {
            console.log('✅ No items to notify about');
            return { success: true, message: 'No items to notify' };
        }

        // Calculate stats
        const stats = {
            fresh: fresh.length,
            expiring: expiring.length,
            expired: expired.length
        };

        console.log('📧 Sending digest:', stats);

        // Send individual emails for each item
        const promises = [];

        expired.forEach(item => {
            promises.push(this.sendExpiryAlert(item, userEmail, 'expired', stats));
        });

        expiring.forEach(item => {
            promises.push(this.sendExpiryAlert(item, userEmail, 'expiring', stats));
        });

        try {
            const results = await Promise.all(promises);
            const successCount = results.filter(r => r.success).length;
            
            console.log(`✅ Sent ${successCount}/${results.length} emails successfully`);
            
            return { 
                success: true, 
                count: successCount,
                total: results.length,
                expired: expired.length,
                expiring: expiring.length
            };
        } catch (error) {
            console.error('❌ Digest sending failed:', error);
            return { success: false, error };
        }
    }

    /**
     * Check if EmailJS is configured
     */
    isConfigured() {
        const configured = 
            this.serviceID === 'service_51ph3kn' && 
            this.templateID === 'template_8i06hlg' &&
            this.publicKey === 'e458uH5kXfeBlzbv9' &&
            typeof emailjs !== 'undefined';
        
        if (!configured) {
            console.warn('⚠️ EmailJS Configuration Status:');
            console.warn('Service ID:', this.serviceID === 'service_51ph3kn' ? '✅' : '❌');
            console.warn('Template ID:', this.templateID === 'template_8i06hlg' ? '✅' : '❌');
            console.warn('Public Key:', this.publicKey === 'e458uH5kXfeBlzbv9' ? '✅' : '❌');
            console.warn('EmailJS Loaded:', typeof emailjs !== 'undefined' ? '✅' : '❌');
        } else {
            console.log('✅ EmailJS fully configured and ready!');
        }
        
        return configured;
    }

    /**
     * Get days until expiry
     */
    getDaysLeft(expiryDate) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const expiry = new Date(expiryDate);
        expiry.setHours(0, 0, 0, 0);
        return Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
    }

    /**
     * Get days message for email
     */
    getDaysMessage(daysLeft) {
        if (daysLeft < 0) {
            const absDays = Math.abs(daysLeft);
            return `Expired ${absDays} day${absDays !== 1 ? 's' : ''} ago`;
        } else if (daysLeft === 0) {
            return 'Expires today!';
        } else if (daysLeft === 1) {
            return '1 day remaining';
        } else {
            return `${daysLeft} days remaining`;
        }
    }

    /**
     * Format date for email
     */
    formatDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        const options = { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            weekday: 'long'
        };
        return date.toLocaleDateString('en-US', options);
    }

    /**
     * Test email configuration
     */
    async testEmail(userEmail) {
        console.log('🧪 Testing email configuration...');
        
        if (!this.isConfigured()) {
            return { 
                success: false, 
                error: 'EmailJS not properly loaded. Make sure the EmailJS script is included in your HTML.' 
            };
        }

        const testItem = {
            name: 'Test Food Item - Fresh Milk',
            category: '🥛 Dairy',
            expiryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            purchaseDate: new Date().toISOString().split('T')[0],
            quantity: '1 Liter',
            location: '🧊 Fridge',
            notes: 'This is a test email from FreshTrack. If you receive this, your email notifications are working perfectly! ✅'
        };

        const stats = {
            fresh: 15,
            expiring: 3,
            expired: 1
        };

        console.log('📧 Sending test email to:', userEmail);
        return await this.sendExpiryAlert(testItem, userEmail, 'expiring', stats);
    }

    /**
     * Send welcome email when user sets up notifications
     */
    async sendWelcomeEmail(userEmail) {
        const welcomeItem = {
            name: 'Welcome to FreshTrack!',
            category: '🎉 Getting Started',
            expiryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            purchaseDate: new Date().toISOString().split('T')[0],
            quantity: 'Getting Started Guide',
            location: '📱 Your Dashboard',
            notes: 'Thank you for setting up email notifications! You will now receive alerts when your food items are about to expire. Start adding items to your FreshTrack dashboard to keep your food fresh and reduce waste! 🌱'
        };

        const stats = {
            fresh: 0,
            expiring: 0,
            expired: 0
        };

        return await this.sendExpiryAlert(welcomeItem, userEmail, 'expiring', stats);
    }
}

// Create global instance
const emailService = new EmailService();

// Log configuration status on load
console.log('📧 EmailJS Service loaded');
console.log('🔍 Configuration check:', emailService.isConfigured() ? '✅ Ready' : '❌ Not Ready');