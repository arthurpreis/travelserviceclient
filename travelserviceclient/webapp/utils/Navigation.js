sap.ui.define([], () => {
    "use strict";
    
    return {
        _goToTravel: function(controller){
            const router = controller.getOwnerComponent().getRouter();
            router.navTo("RouteTravel", {});    
        },

        _goToBooking: function(controller){
            const router = controller.getOwnerComponent().getRouter();
            router.navTo("RouteBooking", {});    
        }
    };
});