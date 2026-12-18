sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast"
], function (Controller, JSONModel, MessageBox, MessageToast) {
    "use strict";

    return Controller.extend("training.travelserviceclient.controller.Booking", {
        _oSelectedBookingContext: null,

        onInit() {
            const oViewModel = new JSONModel({
                hasSelection: false,
                showHint: true,
                loadedText: "Loading bookings...",
                editMode: false,
                showValidation: false,
                validationMessage: ""
            });

            const oDraftModel = new JSONModel({
                bookingNo: "",
                passenger: "",
                serviceType: "",
                provider: "",
                status: "Reserved",
                amount: "",
                currency: "EUR",
                travelNumber: "",
                travelDestination: "",
                travelStatus: ""
            })

            this.getView().setModel(oDraftModel, "draft")
            this.getView().setModel(oViewModel, "view");
        },

        onQueryChange: function () {
            this._applyServerQuery();
        },

        _applyServerQuery: function () {
            const sPassenger = this.byId("passengerSearch")
                .getValue()
                .trim();
            const sService = this.byId("serviceTypeSelect").getSelectedKey();
            const sOrderBy = this.byId("sortSelect").getSelectedKey();

            const aFilters = [];

            if (sService !== "All") {
                aFilters.push("serviceType eq '" + sService + "'");
            }

            if (sPassenger) {
                // OData string literals escape an apostrophe by doubling it.
                const sSafePassenger = sPassenger.replaceAll("'", "''");
                aFilters.push(
                    "contains(passenger,'" + sSafePassenger + "')"
                );
            }

            // The previously selected row may disappear after filtering.
            this.byId("detailPanel").setBindingContext(null);
            this._oSelectedBookingContext = null;
            const oViewModel = this.getView().getModel("view");
            oViewModel.setProperty("/hasSelection", false);
            oViewModel.setProperty("/showHint", true);

            const oListBinding = this.byId("bookingList")
                .getBinding("items");

            // Changing OData V4 binding parameters triggers a fresh read.
            // undefined REMOVES the $filter when all filters are cleared.
            oListBinding.changeParameters({
                "$filter": aFilters.length ? aFilters.join(" and ") : undefined,
                "$orderby": sOrderBy
            });
        },

        onReset: function () {
            this.byId("passengerSearch").setValue("");
            this.byId("serviceTypeSelect").setSelectedKey("All");
            this.byId("sortSelect").setSelectedKey("bookingNo asc");
            this._applyServerQuery();
        },

        onListUpdateFinished: function () {
            // With growing enabled, this is the number CURRENTLY loaded,
            // not necessarily the total number on the backend.
            const iLoaded = this.byId("bookingList").getItems().length;
            this.getView().getModel("view").setProperty(
                "/loadedText",
                "Currently displayed: " + iLoaded + " booking(s)"
            );
        },

        onBookingPress: function (oEvent) {
            const oBookingContext = oEvent.getSource().getBindingContext();
            this._oSelectedBookingContext = oBookingContext;

            this.byId("detailPanel").setBindingContext(oBookingContext);

            const oViewModel = this.getView().getModel("view");
            const oDraftModel = this.getView().getModel("draft");
            oViewModel.setProperty("/hasSelection", true);
            oViewModel.setProperty("/showHint", false);

            const oBooking = oBookingContext.getObject();
            const oTravel = oBooking.travel || {};

            oDraftModel.setData({
                bookingNo: oBooking.bookingNo,
                passenger: oBooking.passenger,
                serviceType: oBooking.serviceType,
                provider: oBooking.provider || "",
                status: oBooking.status,
                amount: oBooking.amount,
                currency: oBooking.currency || "EUR",
                travelNumber: oTravel.travelNumber || "",
                travelDestination: oTravel.destination || "",
                travelStatus: oTravel.status || ""
            });

            this._clearValidation();
            oViewModel.setProperty("/editMode", false);
            this._changeFormMode(this, false);
        },

        _emptyForm: function () {
            this.getView().getModel("draft").setData({
                bookingNo: "",
                passenger: "",
                serviceType: "",
                provider: "",
                status: "Reserved",
                amount: "",
                currency: "EUR",
                travelNumber: "",
                travelDestination: "",
                travelStatus: ""
            });
            this._clearValidation();
        },

        _setFieldState: function (sId, bValid, sMessage) {
            const oControl = this.byId(sId);
            oControl.setValueState(bValid ? "None" : "Error");
            oControl.setValueStateText(bValid ? "" : sMessage);
        },

        _clearValidation: function () {
            [
                "passengerInput",
                "serviceTypeInput",
                "statusInput",
                "amountInput"
            ].forEach((sId) => this._setFieldState(sId, true, ""));

            const oViewModel = this.getView().getModel("view");
            oViewModel.setProperty("/showValidation", false);
            oViewModel.setProperty("/validationMessage", "");
        },

        _getFormData: function () {
            const oDraftModel = this.getView().getModel("draft");
            const sAmount = String(this.byId("amountInput").getValue() ?? "").trim();

            return {
                passenger: this.byId("passengerInput").getValue().trim(),
                provider: this.byId("providerInput").getValue().trim(),
                serviceType: this.byId("serviceTypeInput").getSelectedKey(),
                status: this.byId("statusInput").getSelectedKey(),
                amount: sAmount === "" ? null : Number(sAmount),
                currency: oDraftModel.getProperty("/currency") || "EUR"
            };
        },

        _validateForm: function (oFormData) {
            const aErrors = [];
            const bPassengerValid = Boolean(oFormData.passenger);
            const bServiceTypeValid = Boolean(oFormData.serviceType);
            const bStatusValid = Boolean(oFormData.status);
            const bAmountValid = oFormData.amount === null || (
                Number.isFinite(oFormData.amount) && oFormData.amount >= 0
            );

            this._setFieldState(
                "passengerInput",
                bPassengerValid,
                "Passenger is required."
            );
            this._setFieldState(
                "serviceTypeInput",
                bServiceTypeValid,
                "Service type is required."
            );
            this._setFieldState(
                "statusInput",
                bStatusValid,
                "Booking status is required."
            );
            this._setFieldState(
                "amountInput",
                bAmountValid,
                "Amount must be zero or a positive number."
            );

            if (!bPassengerValid) {
                aErrors.push("Enter a passenger.");
            }
            if (!bServiceTypeValid) {
                aErrors.push("Enter a service type.");
            }
            if (!bStatusValid) {
                aErrors.push("Enter a booking status.");
            }
            if (!bAmountValid) {
                aErrors.push("Enter an amount of zero or more.");
            }

            const oViewModel = this.getView().getModel("view");
            oViewModel.setProperty("/showValidation", aErrors.length > 0);
            oViewModel.setProperty("/validationMessage", aErrors.join(" "));

            return aErrors.length === 0;
        },

        _changeFormMode: function (controller, bMode) {
            [
                "passengerInput",
                "providerInput",
                "serviceTypeInput",
                "statusInput",
                "amountInput"
            ].forEach((sId) => {
                controller.byId(sId).setProperty("editable", bMode);
            });

            controller.byId("saveButton").setProperty("visible", bMode);
        },

        onEdit: function () {
            const oViewModel = this.getView().getModel("view");
            oViewModel.setProperty("/editMode", true);
            this._clearValidation();
            this._changeFormMode(this, true);
            this.byId("passengerInput").focus();
        },

        onSave: async function () {
            const oFormData = this._getFormData();

            if (!this._validateForm(oFormData)) {
                return;
            }

            const oViewModel = this.getView().getModel("view");
            const oContext = this._oSelectedBookingContext;

            if (oContext) {
                ["passenger", "provider", "serviceType", "status", "amount", "currency"]
                    .forEach((sProperty) => {
                        oContext.setProperty(sProperty, oFormData[sProperty]);
                    });
                MessageToast.show("Booking updated");
            } else {
                const oListBinding = this.byId("bookingList").getBinding("items");

                if (!oListBinding) {
                    MessageBox.error("The booking list is not ready yet.");
                    return;
                }

                try {
                    const oData = {
                        bookingNo: await this.getNewBookingNumber(),
                        passenger: oFormData.passenger,
                        provider: oFormData.provider || null,
                        serviceType: oFormData.serviceType,
                        status: oFormData.status || "Reserved",
                        amount: oFormData.amount,
                        currency: oFormData.currency
                    };
                    const oCreatedContext = oListBinding.create(oData);
                    await oCreatedContext.created();
                    MessageToast.show("Booking added");
                } catch (oError) {
                    MessageBox.error("Booking could not be added: " + oError.message);
                    return;
                }
            }

            oViewModel.setProperty("/editMode", false);
            this._changeFormMode(this, false);
            this._applyServerQuery();
        },

        onAddBooking: function () {
            const oViewModel = this.getView().getModel("view");
            this._oSelectedBookingContext = null;
            this.byId("detailPanel").setBindingContext(null);
            this._emptyForm();
            oViewModel.setProperty("/hasSelection", true);
            oViewModel.setProperty("/showHint", false);
            oViewModel.setProperty("/editMode", true);
            this._changeFormMode(this, true);
            this.byId("passengerInput").focus();
        },

        getNewBookingNumber: async function () {
            const oListBinding = this.byId("bookingList").getBinding("items");
            const aContexts = await oListBinding.requestContexts(0, Infinity);
            let iHighestNumber = 999;
            let sPrefix = "BK-";

            aContexts.forEach((oContext) => {
                const sBookingNumber = oContext.getProperty("bookingNo") || "";
                const oMatch = /^(.*?)(\d+)$/.exec(sBookingNumber);

                if (oMatch && Number(oMatch[2]) > iHighestNumber) {
                    iHighestNumber = Number(oMatch[2]);
                    sPrefix = oMatch[1];
                }
            });

            return sPrefix + String(iHighestNumber + 1).padStart(4, "0");
        },

        onDeleteBooking: function () {
            const oContext = this._oSelectedBookingContext;

            if (!oContext) {
                return;
            }

            const sBookingNumber = oContext.getProperty("bookingNo");
            MessageBox.confirm("Delete Booking " + sBookingNumber + "?", {
                onClose: async (sAction) => {
                    if (sAction !== MessageBox.Action.OK) {
                        return;
                    }

                    try {
                        await oContext.delete("$direct");
                        this._oSelectedBookingContext = null;
                        this.byId("detailPanel").setBindingContext(null);
                        this._emptyForm();

                        const oViewModel = this.getView().getModel("view");
                        oViewModel.setProperty("/hasSelection", false);
                        oViewModel.setProperty("/showHint", true);
                        MessageToast.show("Booking deleted");
                    } catch (oError) {
                        MessageBox.error("Delete failed: " + oError.message);
                    }
                }
            });
        }

    });
});
